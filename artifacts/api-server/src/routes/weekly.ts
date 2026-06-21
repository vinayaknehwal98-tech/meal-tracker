import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, completionsTable, mealTemplatesTable } from "@workspace/db";

const router = Router();

router.get("/weekly", async (_req, res) => {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }

  const allCompletions = await db.select().from(completionsTable);
  const totalMeals = await db.select().from(mealTemplatesTable);
  const total = totalMeals.length;

  const result = days.map((date) => ({
    date,
    count: allCompletions.filter((c) => c.date === date).length,
    total,
  }));

  res.json(result);
});

export default router;
