import { createHash, randomBytes } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { validQuestion, verified } from "../src/domain.ts";
import { origins } from "./origins.ts";

const secret = () => randomBytes(32).toString("base64url");
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export const lifetime = 10 * 60_000;
type Role = "owner" | "helper";
type Row = {
  owner: string;
  helper: string | null;
  invite: string | null;
  expires: number;
  approved: number;
  question: string;
  guidance: string | null;
};
function required(value: unknown): asserts value {
  if (!value) throw Error("Invalid request");
}

export class Relay {
  db: DatabaseSync;
  constructor(file = ":memory:") {
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS sessions(owner TEXT PRIMARY KEY, helper TEXT UNIQUE,invite TEXT UNIQUE,expires INTEGER,approved INTEGER DEFAULT 0,question TEXT,guidance TEXT);`);
  }
  clean(now = Date.now()) {
    this.db.prepare("DELETE FROM sessions WHERE expires<=?").run(now);
  }
  handle(role: Role, body: unknown, now = Date.now()) {
    required(body && typeof body === "object" && !Array.isArray(body));
    const { action, token, question, guidance } = body as Record<string, unknown>;
    const size = Object.keys(body).length;
    required(typeof action === "string" && size === (action === "send" ? 3 : 2));
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.clean(now);
      const run = () => {
        if (action === "create") {
          required(role === "owner" && validQuestion(question));
          const token = secret(),
            invite = secret(),
            expires = now + lifetime;
          this.db
            .prepare("INSERT INTO sessions(owner,invite,expires,question) VALUES (?,?,?,?)")
            .run(digest(token), digest(invite), expires, JSON.stringify(question));
          return { token, invite, expires };
        }
        required(typeof token === "string" && /^[\w-]{43}$/.test(token));
        const key = digest(token);
        if (action === "redeem") {
          required(role === "helper");
          const next = secret();
          const row = this.db
            .prepare("UPDATE sessions SET helper=?,invite=NULL WHERE invite=? RETURNING expires")
            .get(digest(next), key);
          return row ? { token: next, expires: Number(row.expires) } : { ended: true };
        }
        const row = this.db
          .prepare(
            role === "owner"
              ? "SELECT * FROM sessions WHERE owner=?"
              : "SELECT * FROM sessions WHERE helper=?",
          )
          .get(key) as Row | undefined;
        if (!row) return { ended: true };
        if (action === "end") {
          required(role === "owner");
          this.db.prepare("DELETE FROM sessions WHERE owner=?").run(row.owner);
          return { ended: true };
        }
        if (action === "approve") {
          required(role === "owner" && row.helper && !row.approved);
          this.db.prepare("UPDATE sessions SET approved=1 WHERE owner=?").run(row.owner);
          row.approved = 1;
        } else if (action === "send") {
          required(role === "helper" && row.approved && !row.guidance && verified(guidance));
          row.guidance = JSON.stringify(guidance);
          this.db
            .prepare("UPDATE sessions SET guidance=? WHERE owner=?")
            .run(row.guidance, row.owner);
        } else required(action === "status");
        return {
          expires: row.expires,
          joined: !!row.helper,
          approved: !!row.approved,
          sent: !!row.guidance,
          ...(role === "helper" && row.approved ? { question: JSON.parse(row.question) } : {}),
          ...(role === "owner" && row.guidance ? { guidance: JSON.parse(row.guidance) } : {}),
        };
      };
      const response = run();
      this.db.exec("COMMIT");
      return response;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
}
const limits = new Map<string, { until: number; count: number }>();
export function endpoint() {
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.SESSION_DB || process.env.SESSION_DB === ":memory:")
  )
    throw Error("SESSION_DB required");
  const relay = new Relay(process.env.SESSION_DB);
  setInterval(() => {
    relay.clean();
    for (const [key, value] of limits) if (value.until < Date.now()) limits.delete(key);
  }, 30000).unref();
  return async (req: IncomingMessage, res: ServerResponse) => {
    const origin = req.headers.origin;
    res.setHeader("Vary", "Origin");
    if (origin !== origins.owner && origin !== origins.helper) {
      res.writeHead(403).end();
      return;
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }
    try {
      required(req.method === "POST" && req.headers["content-type"] === "application/json");
      let raw = "";
      for await (const part of req) {
        raw += part;
        required(raw.length <= 1024);
      }
      const data = JSON.parse(raw);
      if (["create", "redeem"].includes(data.action)) {
        const id = req.socket.remoteAddress || "local";
        const limit = limits.get(id);
        if (!limit || limit.until < Date.now())
          limits.set(id, { count: 1, until: Date.now() + 60000 });
        else if (++limit.count > 40) {
          res.writeHead(429).end();
          return;
        }
      }
      const reply = relay.handle(origin === origins.owner ? "owner" : "helper", data);
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(reply));
    } catch {
      res.writeHead(400).end();
    }
  };
}
