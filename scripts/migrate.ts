import "./env";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, closeDb } from "../src/db";

(async () => {
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Database schema is up to date.");
  await closeDb();
})().catch((e) => { console.error(e.message); process.exit(1); });
