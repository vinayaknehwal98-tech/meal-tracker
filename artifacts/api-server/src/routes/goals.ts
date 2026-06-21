import { Router } from "express";
import { db, goalsTable } from "@workspace/db";
import { SetGoalsBody } from "@workspace/api-zod";

const router = Router();

router.get("/goals", async (_req, res) => {
  const goals = await db.select().from(goalsTable).limit(1);
  if (goals.length === 0) {
    const [created] = await db
      .insert(goalsTable)
      .values({ calories: "3500", protein: "220", carbs: "400", fat: "100" })
      .returning();
    res.json({
      ...created,
      calories: Number(created.calories),
      protein: Number(created.protein),
      carbs: Number(created.carbs),
      fat: Number(created.fat),
    });
    return;
  }
  const g = goals[0];
  res.json({
    ...g,
    calories: Number(g.calories),
    protein: Number(g.protein),
    carbs: Number(g.carbs),
    fat: Number(g.fat),
  });
});

router.put("/goals", async (req, res) => {
  const parsed = SetGoalsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const existing = await db.select().from(goalsTable).limit(1);
  let goal;
  if (existing.length === 0) {
    const [created] = await db.insert(goalsTable).values(parsed.data).returning();
    goal = created;
  } else {
    const [updated] = await db
      .update(goalsTable)
      .set(parsed.data)
      .returning();
    goal = updated;
  }
  res.json({
    ...goal,
    calories: Number(goal.calories),
    protein: Number(goal.protein),
    carbs: Number(goal.carbs),
    fat: Number(goal.fat),
  });
});

export default router;
