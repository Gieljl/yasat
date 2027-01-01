// A game of the score tracker on more than one device. Pure functions over
// plain JSON: the SharedGameRoom in worker.ts keeps the game, and test mode of
// the app uses them too, without a server (src/features/share/demoRoom.ts).
//
// The server has the one true game. A device sends what it wants to change (an
// Op), and everyone gets the whole game back.

import { MAX_HAND, MAX_YASAT, onlyCallerOf, scoreHands } from "../../src/features/game/scoreHands";
import { InputError, LENGTHS, MAX_PLAYERS } from "./stats";

/** What the devices of others may do: only look, enter one's own points, or enter everything. */
export type Access = "view" | "own" | "all";
export const ACCESS: readonly Access[] = ["view", "own", "all"];

export interface SharedPlayer {
  id: number;
  name: string;
  color: string;
}
export interface SharedScore {
  id: number;
  score: number;
  stats: { name: string }[];
  yasatStreak: number;
}
export interface SharedWeight {
  statName: string;
  weight: number;
}
export type Length = "bo10" | "firstTo10" | "classic";

export interface SharedGame {
  access: Access;
  players: SharedPlayer[];
  length: Length;
  weights: SharedWeight[];
  /** The scores after every round. The first are those of the start. */
  rounds: SharedScore[][];
  /** Rounds that were undone, the next one to bring back first. */
  undone: SharedScore[][];
  /** The round that is being entered: points per player, and who called Yasat. */
  draft: { hands: Record<number, number>; caller: number | null };
}

/** `at` is the number of rounds the sender saw, so nothing is done twice or to a round nobody saw. */
export type Op =
  | { type: "round"; at: number; hands: Record<number, number>; caller: number }
  | { type: "hand"; at: number; player: number; points: number; yasat: boolean }
  | { type: "undo"; at: number }
  | { type: "redo"; at: number }
  | { type: "access"; access: Access }
  | { type: "weights"; weights: SharedWeight[] }
  | { type: "restart" }
  | { type: "end" };

/** Who sends an op: the device that shared the game, or another one that plays as `you`. */
export interface Sender {
  host: boolean;
  you: number | null;
}

export type Problem = "changed" | "denied" | "invalid";
export class OpError extends Error {
  constructor(public problem: Problem) {
    super(problem);
  }
}

export type ClientMessage =
  | { type: "hello"; key?: string; you: number | null }
  | { type: "you"; you: number | null }
  | { type: "op"; n: number; op: Op };

export type ServerMessage =
  /** `taken`: the players that other devices enter points for. `devices`: how many are connected. */
  | { type: "game"; game: SharedGame; taken: number[]; devices: number }
  | { type: "done"; n: number }
  | { type: "error"; n: number; problem: Problem }
  /** The game is not shared (any more). */
  | { type: "gone" };

const MAX_ROUNDS = 1000;
/** A shared game that nobody changes is deleted after this. */
export const KEEP_MS = 7 * 24 * 60 * 60 * 1000;
/** The most devices on one game. */
export const MAX_DEVICES = 30;

// ------------------------------------------------------------------ codes

/** No letters that look like another one or like a digit. */
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 6;
const CODE = new RegExp(`^[${LETTERS}]{${CODE_LENGTH}}$`);

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
  return Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join("");
}

/** The code in what someone typed, or null. */
export function readCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[^A-Z]/g, "");
  return CODE.test(code) ? code : null;
}

// ------------------------------------------------------------------ input

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new InputError("Not a valid game.");
  return v as Obj;
};
const list = (v: unknown, min: number, max: number): unknown[] => {
  if (!Array.isArray(v) || v.length < min || v.length > max) throw new InputError("Not a valid game.");
  return v;
};
const int = (v: unknown, min: number, max: number): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) throw new InputError("Not a valid game.");
  return v;
};
const text = (v: unknown, pattern: RegExp): string => {
  if (typeof v !== "string" || !pattern.test(v)) throw new InputError("Not a valid game.");
  return v;
};

const readWeights = (v: unknown): SharedWeight[] =>
  list(v, 0, 60).map((w) => ({
    statName: text(obj(w).statName, /^.{1,40}$/),
    weight: int(obj(w).weight, -1000, 1000),
  }));

/** The game an app wants to share: only known fields, all checked. */
export function readGame(input: unknown): SharedGame {
  const o = obj(input);
  const players = list(o.players, 2, MAX_PLAYERS).map((p) => ({
    id: int(obj(p).id, 0, 1e9),
    name: text(obj(p).name, /^.{1,60}$/u),
    // Ends up in a style: nothing that could be more than a color.
    color: text(obj(p).color, /^[#\w(),.%\s-]{1,40}$/),
  }));
  const ids = new Set(players.map((p) => p.id));
  if (ids.size !== players.length) throw new InputError("Not a valid game.");
  const readScores = (v: unknown): SharedScore[] => {
    const scores = list(v, players.length, players.length).map((s) => ({
      id: int(obj(s).id, 0, 1e9),
      score: int(obj(s).score, 0, 100),
      stats: list(obj(s).stats, 0, 60).map((e) => ({ name: text(obj(e).name, /^.{1,40}$/) })),
      yasatStreak: int(obj(s).yasatStreak, 0, MAX_ROUNDS),
    }));
    if (new Set(scores.map((s) => s.id).filter((id) => ids.has(id))).size !== ids.size) {
      throw new InputError("Not a valid game.");
    }
    return scores;
  };
  if (!LENGTHS.includes(o.length as string) || !ACCESS.includes(o.access as Access)) {
    throw new InputError("Not a valid game.");
  }
  return {
    access: o.access as Access,
    length: o.length as Length,
    players,
    weights: readWeights(o.weights),
    rounds: list(o.rounds, 1, MAX_ROUNDS).map(readScores),
    undone: list(o.undone, 0, MAX_ROUNDS).map(readScores),
    draft: { hands: {}, caller: null },
  };
}

// ------------------------------------------------------------------ changes

const emptyDraft = () => ({ hands: {}, caller: null });

function mayDo(op: Op, access: Access, sender: Sender): boolean {
  if (sender.host) return true;
  switch (op.type) {
    case "round":
    case "undo":
    case "redo":
      return access === "all";
    case "hand":
      return access === "all" || (access === "own" && sender.you !== null && op.player === sender.you);
    default:
      return false;
  }
}

function addRound(game: SharedGame, hands: Record<number, number>, caller: number): SharedGame {
  if (game.rounds.length >= MAX_ROUNDS) throw new OpError("invalid");
  const ids = game.players.map((p) => p.id);
  const { scores } = scoreHands(ids, hands, caller, game.rounds[game.rounds.length - 1]);
  return { ...game, rounds: [...game.rounds, scores], undone: [], draft: emptyDraft() };
}

const isHand = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= MAX_HAND;

/**
 * The game after an op. Throws an OpError when the sender may not do it, when
 * the game has moved on, or when it makes no sense. "end" is up to the room.
 */
export function applyOp(game: SharedGame, op: Op, sender: Sender): SharedGame {
  if (!mayDo(op, game.access, sender)) throw new OpError("denied");
  if ("at" in op && op.at !== game.rounds.length) throw new OpError("changed");
  const ids = game.players.map((p) => p.id);

  switch (op.type) {
    case "round": {
      const hands = op.hands && typeof op.hands === "object" ? op.hands : {};
      if (!ids.every((id) => isHand(hands[id])) || !ids.includes(op.caller) || hands[op.caller] > MAX_YASAT) {
        throw new OpError("invalid");
      }
      return addRound(game, hands, op.caller);
    }
    case "hand": {
      if (!ids.includes(op.player) || !isHand(op.points) || (op.yasat && op.points > MAX_YASAT)) {
        throw new OpError("invalid");
      }
      const hands = { ...game.draft.hands, [op.player]: op.points };
      const before = game.draft.caller;
      const caller = op.yasat ? op.player : before === op.player ? null : before;
      if (ids.every((id) => id in hands)) {
        // Everyone is in: the round is complete as soon as it is clear who called.
        const found = caller ?? onlyCallerOf(ids, hands);
        if (found !== null) return addRound(game, hands, found);
      }
      return { ...game, draft: { hands, caller } };
    }
    case "undo":
      if (game.rounds.length < 2) throw new OpError("invalid");
      return {
        ...game,
        rounds: game.rounds.slice(0, -1),
        undone: [game.rounds[game.rounds.length - 1], ...game.undone],
        draft: emptyDraft(),
      };
    case "redo":
      if (!game.undone.length) throw new OpError("invalid");
      return {
        ...game,
        rounds: [...game.rounds, game.undone[0]],
        undone: game.undone.slice(1),
        draft: emptyDraft(),
      };
    case "access":
      if (!ACCESS.includes(op.access)) throw new OpError("invalid");
      return { ...game, access: op.access };
    case "weights":
      return { ...game, weights: readWeights(op.weights) };
    case "restart":
      return {
        ...game,
        rounds: [ids.map((id) => ({ id, score: 0, stats: [], yasatStreak: 0 }))],
        undone: [],
        draft: emptyDraft(),
      };
    default:
      throw new OpError("invalid");
  }
}
