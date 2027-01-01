// @vitest-environment node
import { InputError } from "./stats";
import { applyOp, newCode, OpError, readCode, readGame, type Op, type Sender, type SharedGame } from "./sharedGame";

const HOST: Sender = { host: true, you: null };
const as = (you: number | null): Sender => ({ host: false, you });
const scores = (...totals: number[]) => totals.map((score, i) => ({ id: i + 1, score, stats: [], yasatStreak: 0 }));
const input = {
  access: "own",
  length: "classic",
  players: ["Anna", "Bram", "Mo"].map((name, i) => ({ id: i + 1, name, color: "#ff0000" })),
  weights: [{ statName: "Yasat", weight: 1 }],
  rounds: [scores(0, 0, 0), scores(10, 20, 0)],
  undone: [],
};
const game = (access: SharedGame["access"] = "own") => readGame({ ...input, access });
const totals = (g: SharedGame) => g.rounds[g.rounds.length - 1].map((s) => s.score);
const hand = (player: number, points: number, yasat = false, at = 2): Op => ({ type: "hand", at, player, points, yasat });
const problem = (run: () => unknown) => {
  try {
    run();
  } catch (e) {
    if (e instanceof OpError) return e.problem;
    throw e;
  }
  return null;
};

test("everyone enters their own points, and the last one completes the round", () => {
  let g = applyOp(game(), hand(1, 12), as(1));
  g = applyOp(g, hand(2, 4, true), as(2));
  expect(g.draft).toEqual({ hands: { 1: 12, 2: 4 }, caller: 2 });
  expect(g.rounds).toHaveLength(2);
  g = applyOp(g, hand(3, 9), as(3));
  expect(totals(g)).toEqual([22, 20, 9]);
  expect(g.draft).toEqual({ hands: {}, caller: null });
});

test("the round waits when it is not clear who called Yasat", () => {
  let g = applyOp(game(), hand(1, 3), as(1));
  g = applyOp(g, hand(2, 4), as(2));
  g = applyOp(g, hand(3, 9), as(3));
  expect(g.rounds).toHaveLength(2);
  g = applyOp(g, hand(2, 4, true), as(2));
  // Anna had less: Bram is owned.
  expect(totals(g)).toEqual([10, 55, 9]);
});

test("a caller who changes their mind no longer counts", () => {
  const g = applyOp(applyOp(game(), hand(1, 3, true), as(1)), hand(1, 3), as(1));
  expect(g.draft.caller).toBeNull();
});

test("another device may do no more than the host allows", () => {
  const round: Op = { type: "round", at: 2, hands: { 1: 3, 2: 9, 3: 9 }, caller: 1 };
  const undo: Op = { type: "undo", at: 2 };
  const ops: Op[] = [round, undo, hand(1, 5), hand(2, 5)];
  const allowed = (access: SharedGame["access"], sender: Sender) =>
    ops.map((op) => problem(() => applyOp(game(access), op, sender)) !== "denied");
  expect(allowed("view", as(1))).toEqual([false, false, false, false]);
  expect(allowed("own", as(1))).toEqual([false, false, true, false]);
  expect(allowed("own", as(null))).toEqual([false, false, false, false]);
  expect(allowed("all", as(null))).toEqual([true, true, true, true]);
  expect(allowed("view", HOST)).toEqual([true, true, true, true]);
  const hostOnly: Op[] = [{ type: "access", access: "all" }, { type: "restart" }, { type: "weights", weights: [] }];
  for (const op of hostOnly) {
    expect(problem(() => applyOp(game("all"), op, as(1)))).toBe("denied");
    expect(problem(() => applyOp(game("all"), op, HOST))).toBeNull();
  }
});

test("a change to a round that is no longer the last one is refused", () => {
  expect(problem(() => applyOp(game(), { type: "undo", at: 1 }, HOST))).toBe("changed");
  expect(problem(() => applyOp(game(), hand(1, 5, false, 3), as(1)))).toBe("changed");
});

test("undo, redo and a new start", () => {
  const undone = applyOp(game(), { type: "undo", at: 2 }, HOST);
  expect(totals(undone)).toEqual([0, 0, 0]);
  expect(problem(() => applyOp(undone, { type: "undo", at: 1 }, HOST))).toBe("invalid");
  expect(totals(applyOp(undone, { type: "redo", at: 1 }, HOST))).toEqual([10, 20, 0]);
  const again = applyOp(game(), { type: "restart" }, HOST);
  expect(again.rounds).toHaveLength(1);
  expect(totals(again)).toEqual([0, 0, 0]);
});

test("points that cannot be right are refused", () => {
  for (const op of [hand(1, 0), hand(1, 45), hand(1, 2.5), hand(1, 8, true), hand(1, NaN)]) {
    expect(problem(() => applyOp(game(), op, as(1)))).toBe("invalid");
  }
  const round = (hands: Record<number, number>, caller: number): Op => ({ type: "round", at: 2, hands, caller });
  for (const op of [round({ 1: 3, 2: 4 }, 1), round({ 1: 3, 2: 4, 3: 50 }, 1), round({ 1: 30, 2: 4, 3: 5 }, 1), round({ 1: 3, 2: 4, 3: 5 }, 9)]) {
    expect(problem(() => applyOp(game(), op, HOST))).toBe("invalid");
  }
});

test("only a whole, sound game can be shared", () => {
  expect(readGame({ ...input, secret: "x" })).not.toHaveProperty("secret");
  const bad = [
    null,
    { ...input, players: input.players.slice(0, 1) },
    { ...input, players: input.players.map((p) => ({ ...p, id: 1 })) },
    { ...input, players: input.players.map((p) => ({ ...p, color: "red;}body{display:none" })) },
    { ...input, rounds: [] },
    { ...input, rounds: [scores(0, 0)] },
    { ...input, rounds: [scores(0, 0, 0).map((s) => ({ ...s, id: 1 }))] },
    { ...input, access: "everything" },
    { ...input, length: "forever" },
  ];
  for (const g of bad) expect(() => readGame(g)).toThrow(InputError);
});

test("codes are read as people type them", () => {
  const code = newCode();
  expect(readCode(code)).toBe(code);
  expect(readCode(` ${code.slice(0, 3).toLowerCase()} ${code.slice(3)}`)).toBe(code);
  expect(readCode("ABC")).toBeNull();
  expect(readCode("ABCDEO")).toBeNull();
});
