import { Router } from "express";
import { db, mealTemplatesTable, foodItemsTable, completionsTable, weightLogsTable } from "@workspace/db";

const router = Router();

function toNum(v: unknown): number {
  return Number(v ?? 0);
}

router.get("/export", async (_req, res) => {
  const templates = await db.select().from(mealTemplatesTable);
  const items = await db.select().from(foodItemsTable);
  const completions = await db.select().from(completionsTable);

  const plan = templates.map((t) => ({
    id: t.id,
    name: t.name,
    time: t.time,
    calories: toNum(t.calories),
    protein: toNum(t.protein),
    carbs: toNum(t.carbs),
    fat: toNum(t.fat),
    items: items.filter((i) => i.templateId === t.id).map((i) => ({
      name: i.name,
      amount: i.amount,
      unit: i.unit,
    })),
  }));

  const history = completions
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((c) => {
      const meal = templates.find((t) => t.id === c.templateId);
      return {
        date: c.date,
        meal: meal?.name ?? "Unknown",
        scheduledTime: meal?.time ?? "",
        completedAt: c.completedAt.toISOString(),
      };
    });

  const weightRows = await db.select().from(weightLogsTable).orderBy(weightLogsTable.date);
  const weight = weightRows.map((w) => ({
    date: w.date,
    weightKg: Number(w.weightKg),
    notes: w.notes ?? "",
  }));

  res.json({ plan, history, weight });
});

export default router;
