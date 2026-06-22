import { Router } from "express";
import { db, completionsTable, mealTemplatesTable } from "@workspace/db";
import { getISTNow } from "../lib/ist";

const router = Router();

router.get("/streak", async (_req, res) => {
  const completions = await db.select().from(completionsTable);
  const templates = await db.select().from(mealTemplatesTable);
  const totalMeals = templates.length;

  if (totalMeals === 0) {
    res.json({ current: 0, best: 0 });
    return;
  }

  // Count completions per date
  const byDate = new Map<string, number>();
  for (const c of completions) {
    byDate.set(c.date, (byDate.get(c.date) ?? 0) + 1);
  }

  const now = getISTNow();
  const today = now.toISOString().slice(0, 10);

  // If today is not yet complete, start streak count from yesterday
  const todayDone = (byDate.get(today) ?? 0) >= totalMeals;
  let offset = todayDone ? 0 : 1;

  // Count current streak (consecutive complete days going backwards)
  let current = 0;
  for (let i = offset; i < 365; i++) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    if ((byDate.get(dateStr) ?? 0) >= totalMeals) {
      current++;
    } else {
      break;
    }
  }

  // Count best streak across all history
  const sortedDates = [...byDate.entries()]
    .filter(([, count]) => count >= totalMeals)
    .map(([date]) => date)
    .sort();

  let best = 0;
  let run = 0;
  let prev: string | null = null;

  for (const date of sortedDates) {
    if (prev) {
      const prevMs = new Date(prev).getTime();
      const curMs = new Date(date).getTime();
      const dayDiff = Math.round((curMs - prevMs) / 86_400_000);
      if (dayDiff === 1) {
        run++;
      } else {
        run = 1;
      }
    } else {
      run = 1;
    }
    best = Math.max(best, run);
    prev = date;
  }

  res.json({ current, best });
});

export default router;
