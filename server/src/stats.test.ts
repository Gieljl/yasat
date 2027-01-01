// @vitest-environment node
import { DatabaseSync } from "node:sqlite";
import {
  GameRecord,
  InputError,
  NAME_SQL,
  SCHEMA_SQL,
  UPSERT_SQL,
  nameKey,
  readReport,
  statsAuthorized,
  summarize,
  valuesOf,
} from "./stats";

const NOW = Date.parse("2027-01-15T12:00:00Z");
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const begin = { id: "abcdefgh12", mode: "tracker", length: "bo10", players: 3, ageMs: 0, ended: false, names: ["Anna", "Bram"] };
const end = { ...begin, ageMs: 40 * MINUTE, ended: true, rounds: 10, playMs: 30 * MINUTE };

test("a report becomes a game, with the time and country of the server", () => {
  const { game, names } = readReport({ ...end, country: "US" }, NOW, "NL");
  expect(game).toMatchObject({ startedAt: NOW - 40 * MINUTE, endedAt: NOW, rounds: 10, country: "NL", level: null, won: null });
  expect(names).toEqual(["Anna", "Bram"]);
});

test("input that is no report is refused, and odd values are left out", () => {
  expect(() => readReport(null, NOW)).toThrow(InputError);
  expect(() => readReport({ ...begin, id: "x" }, NOW)).toThrow(InputError);
  expect(() => readReport({ ...begin, mode: "chess" }, NOW)).toThrow(InputError);
  const { game } = readReport({ ...end, players: 900, rounds: -1, length: "<b>", playMs: 50 * DAY }, NOW, "XX");
  expect(game).toMatchObject({ players: null, rounds: null, length: null, playMs: null, country: null });
});

test("names are cleaned, and none are taken from a game against the bots", () => {
  const names = [" Jan  de\nVries ", "anna", "Anna", "", 5, "x".repeat(99)];
  expect(readReport({ ...begin, names }, NOW).names).toEqual(["Jan de Vries", "Anna", "x".repeat(30)]);
  expect(readReport({ ...begin, mode: "ai" }, NOW).names).toEqual([]);
});

test("the end of a game fills in its row, and keeps what was known", () => {
  const db = new DatabaseSync(":memory:");
  SCHEMA_SQL.forEach((sql) => db.exec(sql));
  const store = (input: object, now: number, country: string | null) =>
    db.prepare(UPSERT_SQL).run(...valuesOf(readReport(input, now, country).game));
  store(begin, NOW, "NL");
  store(end, NOW + 41 * MINUTE, null);
  const rows = db.prepare("SELECT * FROM games").all();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ startedAt: NOW, endedAt: NOW + 41 * MINUTE, rounds: 10, country: "NL" });

  for (const name of ["anna", "Anna"]) db.prepare(NAME_SQL).run(nameKey(name), name, NOW);
  expect(db.prepare("SELECT name, games FROM names").all()).toEqual([{ name: "Anna", games: 2 }]);
});

test("the summary counts games, countries, days and names", () => {
  const game = (id: string, r: Partial<GameRecord>): GameRecord => ({
    ...readReport({ ...begin, id: `game-000${id}` }, NOW, "NL").game,
    ...r,
  });
  const s = summarize(
    [
      game("1", { endedAt: NOW, rounds: 10, playMs: 20 * MINUTE }),
      game("2", { startedAt: NOW - DAY, country: "BE" }),
      game("3", { mode: "ai", level: "easy", won: 1, endedAt: NOW, rounds: 4, playMs: MINUTE }),
      game("4", { startedAt: NOW - 50 * DAY, country: null }),
    ],
    [
      { name: "Bram", games: 1, last: NOW },
      { name: "Anna", games: 3, last: NOW },
    ],
    NOW,
  );
  expect(s.totals).toEqual({ games: 4, finished: 2, tracker: 3, ai: 1, last7Days: 3, last30Days: 3 });
  expect(s.since).toBe(NOW - 50 * DAY);
  expect(s.countries).toEqual([
    { country: "NL", tracker: 1, ai: 1 },
    { country: "BE", tracker: 1, ai: 0 },
  ]);
  expect(s.unknownCountry).toBe(1);
  expect(s.daily).toHaveLength(30);
  expect(s.daily[29]).toMatchObject({ day: "2027-01-15", tracker: 1, ai: 1, countries: { NL: 2 } });
  expect(s.daily[28]).toMatchObject({ tracker: 1, countries: { BE: 1 } });
  expect(s.levels).toEqual([{ level: "easy", games: 1, finished: 1, playerWins: 1 }]);
  expect(s.modes[0]).toMatchObject({ mode: "tracker", games: 3, finished: 1, avgRounds: 10 });
  expect(s.names.map((x) => x.name)).toEqual(["Anna", "Bram"]);
});

test("only the whole token opens the statistics", async () => {
  const token = "t".repeat(40);
  expect(await statsAuthorized(`Bearer ${token}`, token)).toBe(true);
  expect(await statsAuthorized(`Bearer ${token.slice(1)}`, token)).toBe(false);
  expect(await statsAuthorized(null, token)).toBe(false);
  expect(await statsAuthorized("Bearer short", "short")).toBe(false);
  expect(await statsAuthorized("Bearer ", undefined)).toBe(false);
});
