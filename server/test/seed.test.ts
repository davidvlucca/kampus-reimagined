import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createDb } from "../src/db/client.ts";
import { assignmentCompletions, assignments, notes, tasks, users } from "../src/db/schema.ts";
import { seedDatabase } from "../src/demo-data.ts";

describe("seed", () => {
  it("nenhum carimbo calculado pelo seed fica no futuro, mesmo com a reposição a correr de madrugada (04:00 UTC)", async () => {
    const handle = createDb({ pgliteDir: "memory" });
    await handle.migrate();
    const now = new Date("2026-11-02T04:00:00Z");
    await seedDatabase(handle.db, { today: "2026-11-02", now });
    const stamps = [
      ...(await handle.db.select({ a: users.lastLoginAt, b: users.tourCompletedAt, c: users.createdAt }).from(users)).flatMap((r) => [r.a, r.b, r.c]),
      ...(await handle.db.select({ a: notes.createdAt, b: notes.updatedAt }).from(notes)).flatMap((r) => [r.a, r.b]),
      ...(await handle.db.select({ a: tasks.createdAt, b: tasks.completedAt }).from(tasks)).flatMap((r) => [r.a, r.b]),
      ...(await handle.db.select({ a: assignments.createdAt, b: assignments.updatedAt }).from(assignments)).flatMap((r) => [r.a, r.b]),
      ...(await handle.db.select({ a: assignmentCompletions.completedAt }).from(assignmentCompletions)).map((r) => r.a),
    ].filter((d): d is Date => d !== null);
    await handle.close();
    // Só os carimbos que o seed calcula. Os automáticos (ex.: tasks.updated_at) são o relógio da base.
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
