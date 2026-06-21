import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, weightLogsTable } from "@workspace/db";

const router = Router();

function toNum(v: unknown): number {
  return Number(v ?? 0);
}

router.get("/weight", async (_req, res) => {
  const logs = await db.select().from(weightLogsTable).orderBy(weightLogsTable.date);
  res.json(logs.map((l) => ({ ...l, weightKg: toNum(l.weightKg) })));
});

router.post("/weight", async (req, res) => {
  const { date, weightKg, notes } = req.body as { date: string; weightKg: number; notes?: string };
  if (!date || !weightKg) { res.status(400).json({ error: "date and weightKg required" }); return; }
  const [log] = await db
    .insert(weightLogsTable)
    .values({ date, weightKg: String(weightKg), notes: notes ?? null })
    .onConflictDoUpdate({
      target: weightLogsTable.date,
      set: { weightKg: String(weightKg), notes: notes ?? null },
    })
    .returning();
  res.status(201).json({ ...log, weightKg: toNum(log.weightKg) });
});

router.delete("/weight/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(weightLogsTable).where(eq(weightLogsTable.id, id));
  res.status(204).send();
});

export default router;
