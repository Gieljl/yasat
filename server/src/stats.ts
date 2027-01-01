// Statistics: one row per game, a count per player name, and the summary the
// /stats/ page shows. Pure functions over plain JSON, so they can be tested
// with vitest; the Stats Durable Object in worker.ts keeps the rows.
//
// The names are counted apart from the games: nothing tells which game, which
// country or which other names a name belongs to. Games are reported by the app
// with POST /stats/game, which anyone can call, so its input is checked and capped.

export type Mode = "tracker" | "ai";
export const MODES: readonly Mode[] = ["tracker", "ai"];
export const LEVELS: readonly string[] = ["easy", "normal", "godlike"];
export const LENGTHS: readonly string[] = ["bo10", "firstTo10", "classic"];

/** One game. A type, not an interface, so it fits SQLite's row type. */
export type GameRecord = {
  id: string;
  mode: Mode;
  /** How well the bots play (only against the bots). */
  level: string | null;
  /** When the game ends: see gameLength.ts of the app. */
  length: string | null;
  /** The number of players, bots too. */
  players: number | null;
  startedAt: number;
  endedAt: number | null;
  rounds: number | null;
  /** Playing time: long gaps between two rounds are capped by the app. */
  playMs: number | null;
  /** Against the bots: 1 when the player won, 0 when a bot did. */
  won: number | null;
  /** Country code (ISO 3166, or "T1" for Tor), as Cloudflare places the connection. */
  country: string | null;
};

export const COLUMNS = [
  "id",
  "mode",
  "level",
  "length",
  "players",
  "startedAt",
  "endedAt",
  "rounds",
  "playMs",
  "won",
  "country",
] as const satisfies ReadonlyArray<keyof GameRecord>;

/** Input that is not a report. */
export class InputError extends Error {}

const DAY = 24 * 60 * 60 * 1000;
/** A game may have begun this long ago: it can be left and picked up again. */
const MAX_AGE = 365 * DAY;
export const MAX_PLAYERS = 20;
export const MAX_NAME = 30;

/** Two capital letters, or "T1" for Tor. "XX" (not known) and anything else is no country. */
export function cleanCountry(v: unknown): string | null {
  return typeof v === "string" && /^([A-Z]{2}|T1)$/.test(v) && v !== "XX" ? v : null;
}

const whole = (v: unknown, min: number, max: number): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : null;
const oneOf = (v: unknown, list: readonly string[]) => (typeof v === "string" && list.includes(v) ? v : null);

/** Each name once, without needless spaces and control characters, cut to a sane length. */
function cleanNames(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const names = new Map<string, string>();
  for (const raw of v.slice(0, MAX_PLAYERS)) {
    if (typeof raw !== "string") continue;
    const clean = raw.replace(/[\p{C}\s]+/gu, " ").trim();
    const name = [...clean].slice(0, MAX_NAME).join("").trim();
    if (name) names.set(nameKey(name), name);
  }
  return [...names.values()];
}

/** "Anna" and "anna" are one name. */
export const nameKey = (name: string) => name.normalize("NFC").toLowerCase();

/**
 * The row for a game the app reports: when it begins, and once more when it is
 * over. Times come from the server's clock: the app says how long ago the game
 * began, so a phone with a wrong clock cannot put it on another day. The
 * country is the server's, never the app's.
 */
export function readReport(input: unknown, now: number, country: unknown = null): { game: GameRecord; names: string[] } {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  if (typeof o.id !== "string" || !/^[A-Za-z0-9_-]{8,40}$/.test(o.id)) throw new InputError("Not a valid game id.");
  if (o.mode !== "tracker" && o.mode !== "ai") throw new InputError("Not a valid mode.");
  const age = whole(o.ageMs, 0, MAX_AGE) ?? 0;
  const ended = o.ended === true;
  return {
    game: {
      id: o.id,
      mode: o.mode,
      level: o.mode === "ai" ? oneOf(o.level, LEVELS) : null,
      length: oneOf(o.length, LENGTHS),
      players: whole(o.players, 2, MAX_PLAYERS),
      startedAt: now - age,
      endedAt: ended ? now : null,
      rounds: ended ? whole(o.rounds, 1, 1000) : null,
      playMs: ended ? whole(o.playMs, 0, Math.min(age, 7 * DAY)) : null,
      won: ended && o.mode === "ai" && typeof o.won === "boolean" ? Number(o.won) : null,
      country: cleanCountry(country),
    },
    names: o.mode === "tracker" ? cleanNames(o.names) : [],
  };
}

export const SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,
  level TEXT,
  length TEXT,
  players INTEGER,
  startedAt INTEGER NOT NULL,
  endedAt INTEGER,
  rounds INTEGER,
  playMs INTEGER,
  won INTEGER,
  country TEXT
)`,
  `CREATE TABLE IF NOT EXISTS names (key TEXT PRIMARY KEY, name TEXT NOT NULL, games INTEGER NOT NULL, last INTEGER NOT NULL)`,
];

/** A new game, or the end of one that is known: what the end does not say stays as it was. */
export const UPSERT_SQL =
  `INSERT INTO games (${COLUMNS.join(", ")}) VALUES (${COLUMNS.map(() => "?").join(", ")}) ` +
  `ON CONFLICT(id) DO UPDATE SET ${COLUMNS.filter((c) => c !== "id" && c !== "startedAt")
    .map((c) => `${c} = COALESCE(excluded.${c}, ${c})`)
    .join(", ")}`;

export const KNOWN_SQL = "SELECT COUNT(*) AS n FROM games WHERE id = ?";

/** One game more for a name. The spelling is that of the last time. */
export const NAME_SQL =
  "INSERT INTO names (key, name, games, last) VALUES (?, ?, 1, ?) " +
  "ON CONFLICT(key) DO UPDATE SET name = excluded.name, games = games + 1, last = excluded.last";

export const valuesOf = (r: GameRecord) => COLUMNS.map((c) => r[c]);

// ------------------------------------------------------------------ summary

export interface NameCount {
  name: string;
  games: number;
  /** When the last of those games was reported. */
  last: number;
}

export interface StatsDay {
  /** YYYY-MM-DD. */
  day: string;
  tracker: number;
  ai: number;
  /** Games per country code. */
  countries: Record<string, number>;
  unknownCountry: number;
}

export interface StatsSummary {
  generatedAt: number;
  /** When the first game began. */
  since: number | null;
  totals: { games: number; finished: number; tracker: number; ai: number; last7Days: number; last30Days: number };
  /** The averages are those of finished games. */
  modes: Array<{
    mode: Mode;
    games: number;
    finished: number;
    avgPlayers: number | null;
    avgRounds: number | null;
    avgMs: number | null;
    medianMs: number | null;
  }>;
  /** Against the bots, per level: how often the player won. */
  levels: Array<{ level: string; games: number; finished: number; playerWins: number }>;
  lengths: Array<{ length: string; games: number }>;
  /** Games begun per day (UTC), the last DAYS days, oldest first. */
  daily: StatsDay[];
  /** Where games were played, most first. */
  countries: Array<{ country: string; tracker: number; ai: number }>;
  unknownCountry: number;
  /** The names of players in the score tracker, most used first. */
  names: NameCount[];
}

export const DAYS = 30;

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
const nums = (xs: Array<number | null>) => xs.filter((x): x is number => x !== null);
const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);

/** What the /stats/ page shows, from all rows. */
export function summarize(games: GameRecord[], names: NameCount[], now: number): StatsSummary {
  const ofMode = (mode: Mode) => games.filter((r) => r.mode === mode);
  const done = (rows: GameRecord[]) => rows.filter((r) => r.endedAt !== null);
  const within = (days: number) => games.filter((r) => r.startedAt > now - days * DAY).length;

  const today = Date.parse(dayOf(now));
  const daily = Array.from({ length: DAYS }, (_, i): StatsDay => ({
    day: dayOf(today - (DAYS - 1 - i) * DAY),
    tracker: 0,
    ai: 0,
    countries: {},
    unknownCountry: 0,
  }));
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const byCountry = new Map<string, { country: string; tracker: number; ai: number }>();
  let unknownCountry = 0;
  for (const { mode, country, startedAt } of games) {
    const day = byDay.get(dayOf(startedAt));
    if (day) day[mode] += 1;
    if (!country) {
      unknownCountry += 1;
      if (day) day.unknownCountry += 1;
      continue;
    }
    if (day) day.countries[country] = (day.countries[country] ?? 0) + 1;
    const entry = byCountry.get(country) ?? { country, tracker: 0, ai: 0 };
    entry[mode] += 1;
    byCountry.set(country, entry);
  }

  return {
    generatedAt: now,
    since: games.length ? games.reduce((min, r) => Math.min(min, r.startedAt), Infinity) : null,
    totals: {
      games: games.length,
      finished: done(games).length,
      tracker: ofMode("tracker").length,
      ai: ofMode("ai").length,
      last7Days: within(7),
      last30Days: within(30),
    },
    modes: MODES.map((mode) => {
      const rows = ofMode(mode);
      const ended = done(rows);
      const times = nums(ended.map((r) => r.playMs));
      return {
        mode,
        games: rows.length,
        finished: ended.length,
        avgPlayers: avg(nums(rows.map((r) => r.players))),
        avgRounds: avg(nums(ended.map((r) => r.rounds))),
        avgMs: avg(times),
        medianMs: median(times),
      };
    }).filter((m) => m.games > 0),
    levels: LEVELS.map((level) => {
      const rows = ofMode("ai").filter((r) => r.level === level);
      return { level, games: rows.length, finished: done(rows).length, playerWins: rows.filter((r) => r.won === 1).length };
    }).filter((l) => l.games > 0),
    lengths: LENGTHS.map((length) => ({ length, games: games.filter((r) => r.length === length).length })).filter((l) => l.games > 0),
    daily,
    countries: [...byCountry.values()].sort((a, b) => b.tracker + b.ai - (a.tracker + a.ai) || a.country.localeCompare(b.country)),
    unknownCountry,
    names: [...names].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name)),
  };
}

// ------------------------------------------------------------------ access

/** A shorter token is treated as none at all: the statistics stay closed. */
export const MIN_TOKEN = 32;

/**
 * Does the Authorization header carry the statistics token? Both are hashed
 * first, so the comparison takes the same time however much of it was right.
 */
export async function statsAuthorized(header: string | null, secret: string | undefined): Promise<boolean> {
  if (!secret || secret.trim().length < MIN_TOKEN) return false;
  const given = header?.replace(/^Bearer\s+/i, "").trim() ?? "";
  if (!given) return false;
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(given), hash(secret.trim())]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Reports one sender (by a hash of their address) may send in an hour: two per game, so plenty. */
export const REPORTS_PER_HOUR = 60;
