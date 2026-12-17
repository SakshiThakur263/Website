import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

function loadDevVars(rootDir: string): Record<string, string> {
  const varsPath = path.join(rootDir, ".dev.vars");
  const result: Record<string, string> = {};
  if (!fs.existsSync(varsPath)) return result;

  const content = fs.readFileSync(varsPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

function normalizeParam(val: unknown): string | number | null | Uint8Array {
  if (val === undefined || val === null) return null;
  if (typeof val === "boolean") return val ? 1 : 0;
  if (typeof val === "number" || typeof val === "string") return val;
  if (val instanceof Uint8Array) return val;
  return String(val);
}

function createLocalD1(dbFilePath: string) {
  fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
  const sqlite = new DatabaseSync(dbFilePath);
  sqlite.exec("PRAGMA foreign_keys = ON;");

  const makeStatement = (sql: string, boundParams: unknown[] = []) => {
    const runStatement = () => {
      const stmt = sqlite.prepare(sql);
      const clean = boundParams.map(normalizeParam);
      const trimmed = sql.trimStart().toUpperCase();
      if (
        trimmed.startsWith("SELECT") ||
        trimmed.startsWith("PRAGMA") ||
        trimmed.startsWith("WITH")
      ) {
        const results = stmt.all(...clean);
        return { results, success: true, meta: { changes: 0, last_row_id: 0 } };
      }
      const info = stmt.run(...clean);
      return {
        results: [],
        success: true,
        meta: {
          changes: Number(info.changes ?? 0),
          last_row_id: Number(info.lastInsertRowid ?? 0),
        },
      };
    };

    return {
      bind(...params: unknown[]) {
        return makeStatement(sql, params);
      },
      async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
        const stmt = sqlite.prepare(sql);
        const clean = boundParams.map(normalizeParam);
        const row = (stmt.get(...clean) as Record<string, unknown> | undefined) ?? null;
        if (!row) return null;
        if (colName) {
          return ((row[colName] as T | undefined) ?? null) as T | null;
        }
        return row as T;
      },
      async all<T = Record<string, unknown>>() {
        const stmt = sqlite.prepare(sql);
        const clean = boundParams.map(normalizeParam);
        const results = stmt.all(...clean) as T[];
        return { results, success: true, meta: {} };
      },
      async run() {
        return runStatement();
      },
      _execSync: runStatement,
    };
  };

  return {
    prepare(sql: string) {
      return makeStatement(sql);
    },
    async batch(statements: Array<{ _execSync?: () => unknown }>) {
      sqlite.exec("BEGIN;");
      try {
        const out = statements.map((s) => (s._execSync ? s._execSync() : null));
        sqlite.exec("COMMIT;");
        return out;
      } catch (err) {
        sqlite.exec("ROLLBACK;");
        throw err;
      }
    },
    async exec(sql: string) {
      sqlite.exec(sql);
      return { count: 1, duration: 0 };
    },
  };
}

function readNodeRequestBody(req: IncomingMessage): Promise<Buffer | undefined> {
  if (req.method === "GET" || req.method === "HEAD") {
    return Promise.resolve(undefined);
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export function localCloudflareDevPlugin(): Plugin {
  return {
    name: "local-cloudflare-node-dev",
    apply: "serve",
    configureServer(server) {
      const rootDir = server.config.root || process.cwd();
      const db = createLocalD1(path.join(rootDir, ".wrangler", "local-node-d1.sqlite"));

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const reqUrl = req.url || "/";
        if (!reqUrl.startsWith("/api/")) {
          next();
          return;
        }

        try {
          const workerMod = (await server.ssrLoadModule("/src/worker/index.ts")) as {
            default: {
              fetch: (
                request: Request,
                env: Record<string, unknown>,
                ctx: { waitUntil: (p: Promise<unknown>) => void; passThroughOnException: () => void }
              ) => Promise<Response>;
            };
          };

          const devVars = loadDevVars(rootDir);
          const env = {
            DB: db,
            ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || devVars.ADMIN_PASSWORD || "",
            SESSION_SECRET: process.env.SESSION_SECRET || devVars.SESSION_SECRET || "",
          };

          const host = req.headers.host || "localhost:5173";
          const fullUrl = `http://${host}${reqUrl}`;
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (v === undefined) continue;
            if (Array.isArray(v)) {
              for (const item of v) headers.append(k, item);
            } else {
              headers.set(k, v);
            }
          }

          const bodyBuf = await readNodeRequestBody(req);
          const webReq = new Request(fullUrl, {
            method: req.method || "GET",
            headers,
            body: bodyBuf ? new Uint8Array(bodyBuf) : undefined,
          });

          const ctx = {
            waitUntil(promise: Promise<unknown>) {
              promise.catch((err) => console.error("[local-cf waitUntil]", err));
            },
            passThroughOnException() {
              // No-op in local dev
            },
          };

          const webRes = await workerMod.default.fetch(webReq, env, ctx);
          res.statusCode = webRes.status;

          const setCookies =
            typeof (webRes.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie ===
            "function"
              ? (webRes.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
              : [];

          webRes.headers.forEach((value, key) => {
            if (key.toLowerCase() === "set-cookie") return;
            res.setHeader(key, value);
          });
          if (setCookies.length > 0) {
            res.setHeader("set-cookie", setCookies);
          }

          const resBuf = Buffer.from(await webRes.arrayBuffer());
          res.end(resBuf);
        } catch (err) {
          console.error("[local-cf-dev-error]", err);
          res.statusCode = 500;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ error: "Local dev worker error" }));
        }
      });
    },
  };
}
