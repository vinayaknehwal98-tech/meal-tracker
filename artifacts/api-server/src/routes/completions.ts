import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, completionsTable } from "@workspace/db";
import { CreateCompletionBody, DeleteCompletionParams, GetCompletionsQueryParams } from "@workspace/api-zod";
import { getISTDateString } from "../lib/ist";

const router = Router();

router.get("/completions", async (req, res) => {
  const parsed = GetCompletionsQueryParams.safeParse(req.query);
  const date = parsed.success && parsed.data.date ? parsed.data.date : getISTDateString();
  const rows = await db.select().from(completionsTable).where(eq(completionsTable.date, date));
  res.json(rows.map((r) => ({ ...r, completedAt: r.completedAt.toISOString() })));
});

router.post("/completions", async (req, res) => {
  const parsed = CreateCompletionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [row] = await db.insert(completionsTable).values(parsed.data).returning();
  res.status(201).json({ ...row, completedAt: row.completedAt.toISOString() });
});

router.delete("/completions/:id", async (req, res) => {
  const parsed = DeleteCompletionParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(completionsTable).where(eq(completionsTable.id, parsed.data.id));
  res.status(204).send();
});

export default router;
