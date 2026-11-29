import postgres from "postgres";
import { readFileSync } from "fs";
import path from "path";

declare global {
  // eslint-disable-next-line no-var
  var __sql: ReturnType<typeof postgres> | undefined;
  // eslint-disable-next-line no-var
  var __dbReady: Promise<void> | undefined;
}

function makeClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return postgres(url, {
    // Supabase transaction pooler (port 6543) does not support prepared statements.
    prepare: false,
    max: 5,
    idle_timeout: 20,
    ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
    // Counts and INR values fit safely in a JS number.
    types: { bigint: { to: 20, from: [20], serialize: (x: number) => String(x), parse: (x: string) => Number(x) } },
    transform: { undefined: null },
  });
}

export const sql = globalThis.__sql ?? (globalThis.__sql = makeClient());

/** Load the original dataset (drops and recreates every table). */
export async function resetDatabase() {
  const file = path.join(process.cwd(), "db", "seed.sql");
  const script = readFileSync(file, "utf8");
  await sql.unsafe(script);
}

/** Creates tables and loads the original data on first use if the database is empty. */
export function ensureDb(): Promise<void> {
  if (!globalThis.__dbReady) {
    globalThis.__dbReady = (async () => {
      const [{ exists }] = await sql`select to_regclass('public.opportunity_history') is not null as exists`;
      if (!exists) await resetDatabase();
    })().catch((e) => {
      globalThis.__dbReady = undefined;
      throw e;
    });
  }
  return globalThis.__dbReady;
}

export async function logActivity(actor: string, action: string, entity: string, entityId: string | null, details: unknown) {
  await sql`insert into activity_log (actor, action, entity, entity_id, details)
            values (${actor}, ${action}, ${entity}, ${entityId}, ${sql.json(details as never)})`;
}
