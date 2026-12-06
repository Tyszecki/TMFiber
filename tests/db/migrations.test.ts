import { describe, expect, it } from "vitest";
import { createTestDb } from "./harness";

describe("migrations", () => {
  it("apply cleanly on an empty database", async () => {
    const db = await createTestDb();
    const { rows } = await db.query<{ n: number }>(
      "select count(*)::int as n from pg_tables where schemaname = 'public'",
    );
    expect(rows[0].n).toBeGreaterThan(15);
  });
});
