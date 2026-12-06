import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const root = process.cwd();
const migrationsDir = join(root, "supabase", "migrations");

/** Fresh in-memory Postgres with Supabase stubs, all migrations and (optionally) seeds applied. */
export async function createTestDb(options: { seeds?: string[] } = {}) {
  const db = new PGlite();
  await db.exec(readFileSync(join(root, "tests", "db", "supabase-stubs.sql"), "utf8"));
  for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort()) {
    try {
      await db.exec(readFileSync(join(migrationsDir, file), "utf8"));
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${(error as Error).message}`);
    }
  }
  for (const seed of options.seeds ?? []) {
    try {
      await db.exec(readFileSync(join(root, "supabase", seed), "utf8"));
    } catch (error) {
      throw new Error(`Seed ${seed} failed: ${(error as Error).message}`);
    }
  }
  return db;
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>;

type Actor = { role: "anon" } | { role: "authenticated"; userId: string } | { role: "service_role" };

/** Runs `fn` as the given Supabase role (RLS applies), then restores the superuser. */
export async function as<T>(db: TestDb, actor: Actor, fn: () => Promise<T>): Promise<T> {
  const claims =
    actor.role === "authenticated"
      ? JSON.stringify({ sub: actor.userId, role: "authenticated" })
      : JSON.stringify({ role: actor.role });
  await db.query("select set_config('request.jwt.claims', $1, false)", [claims]);
  await db.exec(`set role ${actor.role}`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claims', '', false)");
  }
}

export async function createUser(db: TestDb, email: string, admin = false) {
  const { rows } = await db.query<{ id: string }>(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [email, { locale: "en", full_name: email }],
  );
  const id = rows[0].id;
  if (admin) await db.query("update public.profiles set role = 'admin' where id = $1", [id]);
  return id;
}
