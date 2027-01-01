// The statistics server of Yasat: a Cloudflare Worker with one Durable Object.
//
//   POST /stats/game   { id, mode, ageMs, ended, names, … } → 204: the app reports a game (begun, or over)
//   GET  /stats        → the summary; needs "Authorization: Bearer <STATS_TOKEN>"
//                      (404 while no STATS_TOKEN of at least 32 characters is set)

import { DurableObject } from "cloudflare:workers";
import {
  GameRecord,
  InputError,
  KNOWN_SQL,
  MIN_TOKEN,
  NAME_SQL,
  NameCount,
  REPORTS_PER_HOUR,
  SCHEMA_SQL,
  StatsSummary,
  UPSERT_SQL,
  nameKey,
  readReport,
  statsAuthorized,
  summarize,
  valuesOf,
} from "./stats";

export interface Env {
  STATS: DurableObjectNamespace<Stats>;
  /** Opens GET /stats (a secret). Unset: the statistics are closed to everyone. */
  STATS_TOKEN?: string;
  /** Comma-separated origins allowed to call the API. */
  ALLOWED_ORIGINS: string;
}

const MAX_BODY = 4096;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });

const statsOf = (env: Env) => env.STATS.get(env.STATS.idFromName("all"));

/** A short hash of the sender's address: tells senders apart for the limit, without keeping the address. */
async function senderKey(req: Request): Promise<string> {
  const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`yasat-stats:${ip}`)));
  return Array.from(hash.slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function reportGame(req: Request, env: Env): Promise<Response> {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new InputError("That is too much for one game.");
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    throw new InputError("Expected a JSON body.");
  }
  const country = (req.cf as { country?: unknown } | undefined)?.country;
  const { game, names } = readReport(input, Date.now(), country);
  const ok = await statsOf(env).report(game, names, await senderKey(req));
  return ok ? new Response(null, { status: 204 }) : json({ error: "Too many reports: please try again later." }, 429);
}

async function stats(req: Request, env: Env): Promise<Response> {
  if (!env.STATS_TOKEN || env.STATS_TOKEN.trim().length < MIN_TOKEN) return json({ error: "Not found." }, 404);
  if (!(await statsAuthorized(req.headers.get("Authorization"), env.STATS_TOKEN))) {
    return json({ error: "That is not the statistics token." }, 401);
  }
  return json(await statsOf(env).summary());
}

async function route(req: Request, env: Env): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  const path = new URL(req.url).pathname.replace(/\/+$/, "");
  if (path === "/stats/game" && req.method === "POST") return reportGame(req, env);
  if (path === "/stats" && req.method === "GET") return stats(req, env);
  return json({ error: "Not found." }, 404);
}

function cors(req: Request, env: Env, res: Response): Response {
  const origin = req.headers.get("Origin");
  const out = new Response(res.body, res);
  out.headers.set("Vary", "Origin");
  if (origin && env.ALLOWED_ORIGINS.split(",").some((o) => o.trim() === origin)) {
    out.headers.set("Access-Control-Allow-Origin", origin);
    out.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    out.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    out.headers.set("Access-Control-Max-Age", "86400");
  }
  return out;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      return cors(req, env, await route(req, env));
    } catch (e) {
      if (e instanceof InputError) return cors(req, env, json({ error: e.message }, 400));
      console.error(e);
      return cors(req, env, json({ error: "Something went wrong on the server." }, 500));
    }
  },
} satisfies ExportedHandler<Env>;

/** Keeps the statistics: one object for all of them. */
export class Stats extends DurableObject<Env> {
  /** Reports per sender in the current hour. Only in memory: forgotten when the object sleeps, which only loosens the limit. */
  private reports = new Map<string, number>();
  private hour = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    for (const statement of SCHEMA_SQL) ctx.storage.sql.exec(statement);
  }

  /** False when the sender has sent too many this hour. */
  report(game: GameRecord, names: string[], sender: string): boolean {
    if (!this.allowed(sender)) return false;
    const { sql } = this.ctx.storage;
    this.ctx.storage.transactionSync(() => {
      // A game is reported twice, its names count once.
      const known = sql.exec<{ n: number }>(KNOWN_SQL, game.id).one().n > 0;
      sql.exec(UPSERT_SQL, ...valuesOf(game));
      if (!known) for (const name of names) sql.exec(NAME_SQL, nameKey(name), name, Date.now());
    });
    return true;
  }

  summary(): StatsSummary {
    const { sql } = this.ctx.storage;
    const games = sql.exec<GameRecord>("SELECT * FROM games").toArray();
    const names = sql.exec<NameCount & Record<string, SqlStorageValue>>("SELECT name, games, last FROM names").toArray();
    return summarize(games, names, Date.now());
  }

  private allowed(sender: string): boolean {
    const hour = Math.floor(Date.now() / (60 * 60 * 1000));
    if (hour !== this.hour) {
      this.hour = hour;
      this.reports.clear();
    }
    const n = this.reports.get(sender) ?? 0;
    if (n >= REPORTS_PER_HOUR) return false;
    this.reports.set(sender, n + 1);
    return true;
  }
}
