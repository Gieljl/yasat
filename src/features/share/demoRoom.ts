/**
 * Takes the place of the server in test mode: a shared game in the storage of
 * this browser, changed by the same code as on the server. Two tabs, or the two
 * iPhones of the test version on a computer, can share a game with its code.
 * For the start states of test mode it plays the other people too.
 */
import {
  applyOp,
  newCode,
  OpError,
  readGame,
  type Op,
  type Sender,
  type SharedGame,
} from '../../../server/src/sharedGame';
import { SendError, type Connection, type Hello, type Listener } from './connection';

/** What the made-up people do: enter their points before or after you, or play on while you watch. */
export type Script = 'before-you' | 'after-you' | 'watch';

interface Room {
  game: SharedGame;
  key: string;
  /** The devices that are on the game, with the player each enters points for. */
  devices: Record<string, number | null>;
  /** Players with a made-up device. */
  robots: number[];
  script?: Script;
}

const PREFIX = 'yasat:demo-room:';
/** So much later a made-up person does something. */
export const ROBOT_MS = 1500;
const WATCH_MS = 5000;
/** The game you watch stops here. */
const WATCH_ROUNDS = 12;

function load(code: string): Room | null {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + code) ?? 'null');
  } catch {
    return null;
  }
}

const here = new Set<() => void>();
function save(code: string, room: Room | null): void {
  if (room) localStorage.setItem(PREFIX + code, JSON.stringify(room));
  else localStorage.removeItem(PREFIX + code);
  // The storage event only reaches the other tabs.
  [...here].forEach((changed) => changed());
}

export function createDemoRoom(
  game: SharedGame,
  { robots = [], script }: { robots?: number[]; script?: Script } = {},
): { code: string; key: string } {
  // Only the last few: nobody cleans these up.
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .slice(0, -3)
    .forEach((k) => localStorage.removeItem(k));
  const code = newCode();
  const key = `demo-${code}`;
  save(code, { game: readGame(game), key, devices: {}, robots, script });
  return { code, key };
}

const among = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** What the made-up people do next, if anything. */
export function robotMove({ game, robots, script }: Room): { op: Op; sender: Sender } | null {
  const at = game.rounds.length;
  const ids = game.players.map((p) => p.id);
  if (script === 'watch') {
    if (at >= WATCH_ROUNDS) return null;
    const caller = ids[among(0, ids.length - 1)];
    const hands = Object.fromEntries(ids.map((id) => [id, id === caller ? among(1, 7) : among(3, 28)]));
    return { op: { type: 'round', at, hands, caller }, sender: { host: true, you: null } };
  }
  if (game.access !== 'own') return null;
  const people = ids.filter((id) => !robots.includes(id));
  if (script === 'after-you' && !people.every((id) => id in game.draft.hands)) return null;
  const next = robots.find((id) => !(id in game.draft.hands));
  if (next === undefined) return null;
  const yasat = game.draft.caller === null;
  return {
    op: { type: 'hand', at, player: next, points: yasat ? among(2, 7) : among(8, 28), yasat },
    sender: { host: false, you: next },
  };
}

export function connectToDemo({ code, key, you }: Hello, listener: Listener): Connection {
  const device = Math.random().toString(36).slice(2);
  let me = you;
  let closed = false;
  let robot: ReturnType<typeof setTimeout> | undefined;

  const apply = (op: Op, sender: Sender) => {
    const room = load(code);
    if (!room) throw new OpError('changed');
    if (op.type === 'end') {
      if (!sender.host) throw new OpError('denied');
      save(code, null);
      return;
    }
    save(code, { ...room, game: applyOp(room.game, op, sender) });
  };

  const changed = () => {
    if (closed) return;
    const room = load(code);
    if (!room) {
      close();
      listener.onGone();
      return;
    }
    const others = Object.entries(room.devices).filter(([id]) => id !== device);
    const taken = others.map(([, player]) => player).filter((p): p is number => p !== null);
    listener.onGame({
      game: room.game,
      taken: [...room.robots, ...taken],
      devices: others.length + 1 + room.robots.length,
    });
    clearTimeout(robot);
    if (!room.script) return;
    robot = setTimeout(
      () => {
        const now = load(code);
        const move = now && robotMove(now);
        if (move) apply(move.op, move.sender);
      },
      room.script === 'watch' ? WATCH_MS : ROBOT_MS,
    );
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === PREFIX + code) changed();
  };

  const present = (player: number | null | undefined) => {
    const room = load(code);
    if (!room) return;
    const { [device]: _, ...devices } = room.devices;
    save(code, { ...room, devices: player === undefined ? devices : { ...devices, [device]: player } });
  };
  const leave = () => present(undefined);

  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(robot);
    here.delete(changed);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pagehide', leave);
    leave();
  }

  here.add(changed);
  window.addEventListener('storage', onStorage);
  window.addEventListener('pagehide', leave);
  // Later, as with a real server.
  setTimeout(() => {
    if (closed) return;
    if (load(code)) present(me);
    else changed();
  });

  return {
    async send(op) {
      try {
        apply(op, { host: key !== null && load(code)?.key === key, you: me });
      } catch (error) {
        throw new SendError(error instanceof OpError ? error.problem : 'invalid');
      }
    },
    setYou(next) {
      me = next;
      present(me);
    },
    close,
  };
}
