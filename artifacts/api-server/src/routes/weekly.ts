import { Router } from "express";
import { db, completionsTable, mealTemplatesTable } from "@workspace/db";
import { getISTNow } from "../lib/ist";

const router = Router();

router.get("/weekly", async (_req, res) => {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = getISTNow();
    d.setUTCDate(d.getUTCDate() - i);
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
