// The server of Yasat: a Cloudflare Worker with a Durable Object for the
// statistics, and one for every game that is shared with more devices.
//
//   POST /games        a game → { code, key }: shares it. The key is for the device that shared it.
//   GET  /games/<code> a WebSocket: the game, every change to it, and ops to change it (sharedGame.ts)
//   POST /stats/game   { id, mode, ageMs, ended, … } → 204: the app reports a game (begun, or over)
//   GET  /stats        → the summary; needs "Authorization: Bearer <STATS_TOKEN>"
//                      (404 while no STATS_TOKEN of at least 32 characters is set)

import { DurableObject } from "cloudflare:workers";
import {
  GameRecord,
  InputError,
  MIN_TOKEN,
  REPORTS_PER_HOUR,
  SCHEMA_SQL,
  StatsSummary,
  UPSERT_SQL,
  readReport,
  statsAuthorized,
  summarize,
  valuesOf,
} from "./stats";
import {
  ClientMessage,
  KEEP_MS,
  MAX_DEVICES,
  OpError,
  Sender,
  ServerMessage,
  SharedGame,
  applyOp,
  newCode,
  readCode,
  readGame,
} from "./sharedGame";

export interface Env {
  STATS: DurableObjectNamespace<Stats>;
  GAMES: DurableObjectNamespace<SharedGameRoom>;
  /** Opens GET /stats (a secret). Unset: the statistics are closed to everyone. */
  STATS_TOKEN?: string;
  /** Comma-separated origins allowed to call the API. */
  ALLOWED_ORIGINS: string;
}

const MAX_BODY = 4096;
/** A long game with many players, with room to spare. What a Durable Object can keep in one value is 2 MB. */
const MAX_GAME = 1_000_000;
/** Games one sender may share in an hour. */
const SHARES_PER_HOUR = 20;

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

async function readJson(req: Request, max: number): Promise<unknown> {
  const text = await req.text();
  if (text.length > max) throw new InputError("That is too much for one game.");
  try {
    return JSON.parse(text);
  } catch {
    throw new InputError("Expected a JSON body.");
  }
}

async function shareGame(req: Request, env: Env): Promise<Response> {
  const game = readGame(await readJson(req, MAX_GAME));
  if (!(await statsOf(env).mayShare(await senderKey(req)))) {
    return json({ error: "Too many games: please try again later." }, 429);
  }
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const key = await env.GAMES.get(env.GAMES.idFromName(code)).create(game);
    if (key) return json({ code, key }, 201);
  }
  return json({ error: "No free code: please try again." }, 503);
}

/** A page of another site could open a WebSocket too: browsers do not stop that, so the server does. */
const allowedOrigin = (req: Request, env: Env) => {
  const origin = req.headers.get("Origin");
  return !!origin && env.ALLOWED_ORIGINS.split(",").some((o) => o.trim() === origin);
};

async function joinGame(req: Request, env: Env, code: string): Promise<Response> {
  if (req.headers.get("Upgrade")?.toLowerCase() !== "websocket") return json({ error: "Expected a WebSocket." }, 426);
  if (!allowedOrigin(req, env)) return json({ error: "Not allowed." }, 403);
  return env.GAMES.get(env.GAMES.idFromName(code)).fetch(req);
}

async function reportGame(req: Request, env: Env): Promise<Response> {
  const input = await readJson(req, MAX_BODY);
  const country = (req.cf as { country?: unknown } | undefined)?.country;
  const game = readReport(input, Date.now(), country);
  const ok = await statsOf(env).report(game, await senderKey(req));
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
  if (path === "/games" && req.method === "POST") return shareGame(req, env);
  const code = path.startsWith("/games/") && req.method === "GET" ? readCode(path.slice("/games/".length)) : null;
  if (code) return joinGame(req, env, code);
  return json({ error: "Not found." }, 404);
}

function cors(req: Request, env: Env, res: Response): Response {
  // A WebSocket: its response cannot be copied, and needs no such headers.
  if (res.webSocket) return res;
  const origin = req.headers.get("Origin");
  const out = new Response(res.body, res);
  out.headers.set("Vary", "Origin");
  if (origin && allowedOrigin(req, env)) {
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
  /** Reports and shared games per sender in the current hour. Only in memory: forgotten when the object sleeps, which only loosens the limit. */
  private reports = new Map<string, number>();
  private hour = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(SCHEMA_SQL);
  }

  /** False when the sender has sent too many this hour. */
  report(game: GameRecord, sender: string): boolean {
    if (!this.allowed(sender, REPORTS_PER_HOUR)) return false;
    this.ctx.storage.sql.exec(UPSERT_SQL, ...valuesOf(game));
    return true;
  }

  summary(): StatsSummary {
    return summarize(this.ctx.storage.sql.exec<GameRecord>("SELECT * FROM games").toArray(), Date.now());
  }

  /** False when the sender has shared too many games this hour. */
  mayShare(sender: string): boolean {
    return this.allowed(`share:${sender}`, SHARES_PER_HOUR);
  }

  private allowed(sender: string, max: number): boolean {
    const hour = Math.floor(Date.now() / (60 * 60 * 1000));
    if (hour !== this.hour) {
      this.hour = hour;
      this.reports.clear();
    }
    const n = this.reports.get(sender) ?? 0;
    if (n >= max) return false;
    this.reports.set(sender, n + 1);
    return true;
  }
}

/** What is kept of a shared game: all of it in one value, until it ends or nobody changes it for a while. */
interface Saved {
  game: SharedGame;
  /** A hash of the key of the device that shared the game. */
  keyHash: string;
}

const hashOf = async (key: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key))), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

/** One game that is shared with more devices, under the name of its code. */
export class SharedGameRoom extends DurableObject<Env> {
  private saved: Saved | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Answered without waking the object: see ping in connection.ts of the app.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    void ctx.blockConcurrencyWhile(async () => {
      this.saved = (await ctx.storage.get<Saved>("saved")) ?? null;
    });
  }

  /** The key of the host, or null when another game has this code. */
  async create(game: SharedGame): Promise<string | null> {
    if (this.saved) return null;
    const key = crypto.randomUUID();
    const keyHash = await hashOf(key);
    if (this.saved) return null;
    await this.save({ game, keyHash });
    return key;
  }

  async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    const known = this.saved !== null && this.ctx.getWebSockets().length < MAX_DEVICES;
    if (known) {
      this.ctx.acceptWebSocket(server);
    } else {
      // A browser does not tell the app the status of a refused WebSocket: say it in a message.
      server.accept();
      server.send(JSON.stringify({ type: "gone" } satisfies ServerMessage));
      server.close(1000, "gone");
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (!this.saved) return this.sendTo(ws, { type: "gone" });
    let message: ClientMessage;
    try {
      if (typeof raw !== "string" || raw.length > 16_384) throw new Error();
      message = JSON.parse(raw);
      if (!message || typeof message !== "object") throw new Error();
    } catch {
      ws.close(1003, "invalid");
      return;
    }

    if (message.type === "hello") {
      const { keyHash } = this.saved;
      const host = typeof message.key === "string" && (await hashOf(message.key)) === keyHash;
      ws.serializeAttachment({ host, you: this.playerId(message.you) } satisfies Sender);
      this.sendAll();
      return;
    }
    const sender = ws.deserializeAttachment() as Sender | null;
    if (!sender) return;
    if (message.type === "you") {
      ws.serializeAttachment({ ...sender, you: this.playerId(message.you) } satisfies Sender);
      this.sendAll();
      return;
    }
    if (message.type !== "op") return;
    const { n, op } = message;
    try {
      if (op?.type === "end") {
        if (!sender.host) throw new OpError("denied");
        this.sendTo(ws, { type: "done", n });
        await this.end();
        return;
      }
      await this.save({ ...this.saved, game: applyOp(this.saved.game, op, sender) });
      this.sendAll();
      this.sendTo(ws, { type: "done", n });
    } catch (e) {
      if (!(e instanceof OpError || e instanceof InputError || e instanceof TypeError)) throw e;
      this.sendTo(ws, { type: "error", n, problem: e instanceof OpError ? e.problem : "invalid" });
    }
  }

  webSocketClose(ws: WebSocket): void {
    if (this.saved) this.sendAll(ws);
  }

  /** Nobody has changed the game for a long time. */
  async alarm(): Promise<void> {
    await this.end();
  }

  private playerId(you: unknown): number | null {
    return this.saved?.game.players.find((p) => p.id === you)?.id ?? null;
  }

  private async save(saved: Saved): Promise<void> {
    this.saved = saved;
    void this.ctx.storage.put("saved", saved);
    await this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
  }

  private async end(): Promise<void> {
    this.saved = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    for (const ws of this.ctx.getWebSockets()) {
      this.sendTo(ws, { type: "gone" });
      ws.close(1000, "gone");
    }
  }

  private sendAll(except?: WebSocket): void {
    if (!this.saved) return;
    const { game } = this.saved;
    const devices = this.ctx
      .getWebSockets()
      .filter((ws) => ws !== except && ws.readyState === WebSocket.OPEN)
      .map((ws) => ({ ws, sender: ws.deserializeAttachment() as Sender | null }))
      .filter((d): d is { ws: WebSocket; sender: Sender } => d.sender !== null);
    for (const { ws } of devices) {
      const others = devices.filter((d) => d.ws !== ws).map((d) => d.sender.you);
      this.sendTo(ws, {
        type: "game",
        game,
        taken: others.filter((id): id is number => id !== null),
        devices: devices.length,
      });
    }
  }

  private sendTo(ws: WebSocket, message: ServerMessage): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      /* it has just closed */
    }
  }
}
