/** The line to the server for one shared game. It is set up again by itself when it breaks. */
import type {
  ClientMessage,
  Op,
  Problem,
  ServerMessage,
  SharedGame,
} from '../../../server/src/sharedGame';
import { STATS_SERVER } from '../../app/server';
import type { Received } from './shareSlice';

export type SendProblem = Problem | 'offline';
export class SendError extends Error {
  constructor(public problem: SendProblem) {
    super(problem);
  }
}

export interface Listener {
  onGame(received: Received): void;
  onOnline(online: boolean): void;
  /** The game is not shared (any more). */
  onGone(): void;
}

export interface Connection {
  /** Done when the server has made the change. Throws a SendError. */
  send(op: Op): Promise<void>;
  setYou(you: number | null): void;
  close(): void;
}

export interface Hello {
  code: string;
  key: string | null;
  you: number | null;
}

const PING_MS = 25_000;
const ANSWER_MS = 8_000;
const MAX_WAIT_MS = 15_000;

export async function createOnServer(game: SharedGame): Promise<{ code: string; key: string }> {
  const response = await fetch(`${STATS_SERVER}/games`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(game),
  });
  if (!response.ok) throw new SendError('offline');
  return response.json();
}

export function connectToServer(hello: Hello, listener: Listener): Connection {
  let { you } = hello;
  let socket: WebSocket | null = null;
  let closed = false;
  let attempts = 0;
  let lastHeard = 0;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let count = 0;
  const waiting = new Map<number, { done(): void; fail(error: SendError): void }>();

  const say = (message: ClientMessage) => {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(message));
    return true;
  };

  const lost = () => {
    waiting.forEach(({ fail }) => fail(new SendError('offline')));
    waiting.clear();
    socket = null;
    if (closed) return;
    listener.onOnline(false);
    clearTimeout(retry);
    retry = setTimeout(open, Math.min(MAX_WAIT_MS, 500 * 2 ** attempts));
    attempts += 1;
  };

  /** Gives up on a socket without waiting for it: after a nap of the phone it may never close. */
  const drop = () => {
    const old = socket;
    if (!old) return;
    old.onopen = old.onmessage = old.onclose = null;
    old.close();
    lost();
  };

  function open() {
    if (closed || socket) return;
    clearTimeout(retry);
    const ws = new WebSocket(`${STATS_SERVER.replace(/^http/, 'ws')}/games/${hello.code}`);
    socket = ws;
    lastHeard = Date.now();
    ws.onopen = () => {
      say({ type: 'hello', you, ...(hello.key ? { key: hello.key } : {}) });
    };
    ws.onmessage = ({ data }) => {
      lastHeard = Date.now();
      if (data === 'pong') return;
      const message = JSON.parse(data) as ServerMessage;
      switch (message.type) {
        case 'game':
          attempts = 0;
          listener.onGame({ game: message.game, taken: message.taken, devices: message.devices });
          break;
        case 'gone':
          close();
          listener.onGone();
          break;
        case 'done':
          waiting.get(message.n)?.done();
          waiting.delete(message.n);
          break;
        case 'error':
          waiting.get(message.n)?.fail(new SendError(message.problem));
          waiting.delete(message.n);
          break;
      }
    };
    ws.onclose = lost;
  }

  const check = () => {
    if (closed) return;
    if (!socket) {
      attempts = 0;
      open();
      return;
    }
    if (socket.readyState === WebSocket.OPEN) socket.send('ping');
    const asked = Date.now();
    setTimeout(() => {
      if (socket && lastHeard < asked) drop();
    }, ANSWER_MS);
  };
  const ping = setInterval(() => {
    if (document.visibilityState === 'visible' && socket) check();
  }, PING_MS);
  // Back in the app, or back on a network: don't wait for the next try.
  const onVisible = () => {
    if (document.visibilityState === 'visible') check();
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', check);

  function close() {
    closed = true;
    clearTimeout(retry);
    clearInterval(ping);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', check);
    const old = socket;
    if (old) old.onopen = old.onmessage = old.onclose = null;
    old?.close();
    lost();
  }

  open();
  return {
    send: (op) =>
      new Promise((resolve, reject) => {
        const n = ++count;
        if (!say({ type: 'op', n, op })) {
          reject(new SendError('offline'));
          return;
        }
        const timer = setTimeout(() => {
          waiting.delete(n);
          reject(new SendError('offline'));
        }, ANSWER_MS);
        waiting.set(n, {
          done: () => {
            clearTimeout(timer);
            resolve();
          },
          fail: (error) => {
            clearTimeout(timer);
            reject(error);
          },
        });
      }),
    setYou(next) {
      you = next;
      say({ type: 'you', you });
    },
    close,
  };
}
