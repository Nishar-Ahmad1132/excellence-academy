import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

type AppDatabase = ReturnType<typeof drizzlePg<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __eaDb?: AppDatabase;
  __eaPgClient?: PGlite | Pool;
  __eaIsPglite?: boolean;
  __eaDbUrl?: string;
  __eaInitPromise?: Promise<void>;
  __eaCleanupRegistered?: boolean;
};

function getPgDataDir(): string {
  if (process.env.VERCEL) {
    return path.join("/tmp", ".data", "pgdata");
  }
  return path.join(process.cwd(), ".data", "pgdata");
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function buildPgPoolFromUrl(databaseUrl: string): Pool {
  // Keep pool small (max: 1 on serverless, max: 3 locally) so Supabase Session Pooler never hits EMAXCONNSESSION
  const poolMax = process.env.VERCEL ? 1 : 3;
  const ssl =
    databaseUrl.includes("supabase.co") ||
    databaseUrl.includes("supabase.com") ||
    databaseUrl.includes("sslmode=require")
      ? { rejectUnauthorized: false }
      : undefined;

  // Handle passwords containing unencoded special chars such as '@', '%', or '#'
  const schemeEnd = databaseUrl.indexOf("://");
  const lastAt = databaseUrl.lastIndexOf("@");

  if (schemeEnd !== -1 && lastAt > schemeEnd) {
    const creds = databaseUrl.slice(schemeEnd + 3, lastAt);
    const firstColon = creds.indexOf(":");
    if (firstColon !== -1) {
      const rawUser = creds.slice(0, firstColon);
      const rawPass = creds.slice(firstColon + 1);
      const safeUser = safeDecode(rawUser);
      const safePass = safeDecode(rawPass);
      const hostPart = databaseUrl.slice(lastAt + 1);
      const [hostPortQuery, dbAndParams = "postgres"] = hostPart.split("/");
      const [host, portStr] = hostPortQuery.split(":");
      const [database] = dbAndParams.split("?");

      return new Pool({
        user: safeUser,
        password: safePass,
        host,
        port: Number(portStr || 5432),
        database: database || "postgres",
        max: poolMax,
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: 10_000,
        ssl,
      });
    }
  }

  return new Pool({
    connectionString: databaseUrl,
    max: poolMax,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl,
  });
}

function createPgliteClient(forceFresh = false): {
  db: AppDatabase;
  client: PGlite;
  isPglite: true;
} {
  const isTest = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
  let pglite: PGlite;

  if (isTest) {
    pglite = new PGlite();
  } else {
    const dataDir = getPgDataDir();
    if (forceFresh && fs.existsSync(dataDir)) {
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
    fs.mkdirSync(dataDir, { recursive: true });
    pglite = new PGlite(dataDir);
  }

  pglite.waitReady.catch(() => {});

  const dbInstance = drizzlePglite(pglite, { schema }) as unknown as AppDatabase;
  globalForDb.__eaDb = dbInstance;
  globalForDb.__eaPgClient = pglite;
  globalForDb.__eaIsPglite = true;

  if (!isTest && !globalForDb.__eaCleanupRegistered) {
    globalForDb.__eaCleanupRegistered = true;
    const shutdown = () => {
      const client = globalForDb.__eaPgClient;
      if (client && globalForDb.__eaIsPglite) {
        (client as PGlite).close().catch(() => {});
      }
    };
    process.once("beforeExit", shutdown);
    process.once("SIGINT", () => {
      shutdown();
      process.exit(0);
    });
    process.once("SIGTERM", () => {
      shutdown();
      process.exit(0);
    });
  }

  return { db: dbInstance, client: pglite, isPglite: true };
}

function createDbInstance(): { db: AppDatabase; client: PGlite | Pool; isPglite: boolean } {
  const databaseUrl = process.env.DATABASE_URL?.trim() || "";

  if (
    globalForDb.__eaDb &&
    globalForDb.__eaPgClient &&
    globalForDb.__eaDbUrl === databaseUrl
  ) {
    return {
      db: globalForDb.__eaDb,
      client: globalForDb.__eaPgClient,
      isPglite: Boolean(globalForDb.__eaIsPglite),
    };
  }

  if (globalForDb.__eaPgClient && globalForDb.__eaDbUrl !== databaseUrl) {
    globalForDb.__eaInitPromise = undefined;
    if (globalForDb.__eaIsPglite) {
      (globalForDb.__eaPgClient as PGlite).close().catch(() => {});
    } else {
      (globalForDb.__eaPgClient as Pool).end().catch(() => {});
    }
    globalForDb.__eaDb = undefined;
    globalForDb.__eaPgClient = undefined;
  }

  if (databaseUrl && !databaseUrl.startsWith("pglite://")) {
    const pool = buildPgPoolFromUrl(databaseUrl);
    const dbInstance = drizzlePg(pool, { schema }) as unknown as AppDatabase;
    globalForDb.__eaDb = dbInstance;
    globalForDb.__eaPgClient = pool;
    globalForDb.__eaIsPglite = false;
    globalForDb.__eaDbUrl = databaseUrl;
    return { db: dbInstance, client: pool, isPglite: false };
  }

  globalForDb.__eaDbUrl = databaseUrl;
  return createPgliteClient(false);
}

createDbInstance();

export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop, receiver) {
    const active = createDbInstance().db;
    const value = Reflect.get(active as object, prop, receiver);
    return typeof value === "function" ? value.bind(active) : value;
  },
});

export function getRawClient(): { client: PGlite | Pool; isPglite: boolean } {
  const { client, isPglite } = createDbInstance();
  return { client, isPglite };
}

export async function ensureDatabaseReady(): Promise<void> {
  if (globalForDb.__eaInitPromise) {
    return globalForDb.__eaInitPromise;
  }

  globalForDb.__eaInitPromise = (async () => {
    let { client, isPglite } = createDbInstance();

    if (isPglite) {
      try {
        await (client as PGlite).waitReady;
      } catch (err) {
        console.warn(
          "Local PGlite checkpoint was interrupted; resetting pgdata...",
          err instanceof Error ? err.message : err
        );
        try {
          await (client as PGlite).close();
        } catch {
          // ignore close errors
        }
        const recovered = createPgliteClient(true);
        client = recovered.client;
        isPglite = true;
        await client.waitReady;
      }
    }

    // Fast schema check: only run full DDL if the users table doesn't exist yet
    let schemaExists = false;
    try {
      if (isPglite) {
        const res = await (client as PGlite).query<{ exists: string | null }>(
          `SELECT to_regclass('public.users') AS exists`
        );
        schemaExists = Boolean(res.rows[0]?.exists);
      } else {
        const res = await (client as Pool).query<{ exists: string | null }>(
          `SELECT to_regclass('public.users') AS exists`
        );
        schemaExists = Boolean(res.rows[0]?.exists);
      }
    } catch {
      schemaExists = false;
    }

    if (!schemaExists) {
      const schemaPath = path.join(
        process.cwd(),
        "supabase",
        "migrations",
        "001_initial_schema.sql"
      );

      if (fs.existsSync(schemaPath)) {
        const ddl = fs.readFileSync(schemaPath, "utf8");
        const safeDdl = isPglite
          ? ddl.replace(/CREATE EXTENSION IF NOT EXISTS "pgcrypto";/gi, "")
          : ddl;

        if (isPglite) {
          await (client as PGlite).exec(safeDdl);
        } else {
          await (client as Pool).query(safeDdl);
        }
      }
    }

    const existingUsers = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
    if (existingUsers.length === 0) {
      const { bootstrapCleanDatabase } = await import("./bootstrap");
      await bootstrapCleanDatabase();
    }
  })().catch((err) => {
    globalForDb.__eaInitPromise = undefined;
    throw err;
  });

  return globalForDb.__eaInitPromise;
}
