import { env } from "cloudflare:workers";
import { createPlan, planSchema, type Plan } from "./plan";

// Single household, local prototype. This boundary can later become a
// household-scoped repository without changing the form or API contract.
async function database() {
  const db = env.DB;
  if (!db) throw new Error("The local planning database is unavailable.");
  await db.prepare("CREATE TABLE IF NOT EXISTS household_plan (id INTEGER PRIMARY KEY CHECK (id = 1), document TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, updated_at TEXT)").run();
  await db.prepare("INSERT OR IGNORE INTO household_plan (id, document, revision) VALUES (1, ?, 0)").bind(JSON.stringify(createPlan())).run();
  return db;
}
export async function readPlan() {
  const db = await database();
  const row = await db.prepare("SELECT document, revision, updated_at FROM household_plan WHERE id = 1").first<{ document: string; revision: number; updated_at: string | null }>();
  if (!row) throw new Error("The saved plan could not be read.");
  return { plan: planSchema.parse(JSON.parse(row.document)), revision: row.revision, updatedAt: row.updated_at };
}
export async function writePlan(plan: Plan, revision: number) {
  const db = await database();
  const updatedAt = new Date().toISOString();
  const result = await db.prepare("UPDATE household_plan SET document = ?, revision = revision + 1, updated_at = ? WHERE id = 1 AND revision = ?").bind(JSON.stringify(plan), updatedAt, revision).run();
  return result.meta.changes === 1 ? { revision: revision + 1, updatedAt } : null;
}
