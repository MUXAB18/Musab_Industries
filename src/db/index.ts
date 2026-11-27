import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const g = globalThis as unknown as { _pool?: Pool; _db?: NodePgDatabase<typeof schema> };

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local, then run: npm run db:setup");
  g._pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  g._pool.on("error", (e) => console.error("[db]", e.message));
  return drizzle(g._pool, { schema });
}

/** Lazy so that importing this module never needs a database (e.g. during a build). */
export const db = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_, prop) {
    const real = (g._db ??= connect());
    const v = Reflect.get(real, prop, real);
    return typeof v === "function" ? v.bind(real) : v;
  },
});
export const closeDb = async () => { await g._pool?.end(); g._pool = undefined; g._db = undefined; };
export * from "./schema";
