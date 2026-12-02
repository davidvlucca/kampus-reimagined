import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createDb } from "../src/db/client.ts";
import { notes, tasks, users } from "../src/db/schema.ts";
import { seedDatabase } from "../src/demo-data.ts";

describe("seed", () => {
  it("nenhum carimbo fica no futuro, mesmo com a reposição a correr de madrugada (04:00 UTC)", async () => {
    const handle = createDb({ pgliteDir: "memory" });
    await handle.migrate();
    const now = new Date("2026-11-02T04:00:00Z");
    await seedDatabase(handle.db, { today: "2026-11-02", now });
    const stamps = [
      ...(await handle.db.select({ a: users.lastLoginAt, b: users.tourCompletedAt, c: users.createdAt }).from(users)).flatMap((r) => [r.a, r.b, r.c]),
      ...(await handle.db.select({ a: notes.updatedAt }).from(notes)).map((r) => r.a),
      ...(await handle.db.select({ a: tasks.completedAt }).from(tasks)).map((r) => r.a),
    ].filter((d): d is Date => d !== null);
    await handle.close();
    expect(stamps.length).toBeGreaterThan(50);
    // Antes contavam-se a partir do meio-dia: um login "há 1 hora" ficava às 11:00, sete horas depois da reposição.
    expect(stamps.filter((d) => d > now)).toEqual([]);
  });

  it("recusa correr com DATABASE_URL definido sem --allow-remote", () => {
    const script = fileURLToPath(new URL("../src/seed.ts", import.meta.url));
    const res = spawnSync(process.execPath, [script, "--reset"], {
      env: { ...process.env, DATABASE_URL: "postgres://user:pass@db.example.com/kampus" },
      encoding: "utf8",
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/Seed refused/);
  });
});
