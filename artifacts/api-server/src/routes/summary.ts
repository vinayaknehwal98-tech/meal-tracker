import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, mealsTable, foodEntriesTable, goalsTable } from "@workspace/db";
import { GetDailySummaryQueryParams } from "@workspace/api-zod";

const router = Router();

function toNum(v: unknown): number {
  return Number(v ?? 0);
}

async function getOrCreateGoals() {
  const goals = await db.select().from(goalsTable).limit(1);
  if (goals.length === 0) {
    const [created] = await db
      .insert(goalsTable)
      .values({ calories: "3500", protein: "220", carbs: "400", fat: "100" })
      .returning();
    return created;
  }
  return goals[0];
}

router.get("/summary/daily", async (req, res) => {
  const parsed = GetDailySummaryQueryParams.safeParse(req.query);
  const date = parsed.success && parsed.data.date ? parsed.data.date : new Date().toISOString().slice(0, 10);

  const meals = await db.select().from(mealsTable).where(eq(mealsTable.date, date));
  const mealIds = meals.map((m) => m.id);

  let foods: Awaited<ReturnType<typeof db.select>>  = [];
  if (mealIds.length > 0) {
    const allFoods = await db.select().from(foodEntriesTable);
    foods = allFoods.filter((f) => mealIds.includes(f.mealId));
  }

  const totalCalories = foods.reduce((s, f) => s + toNum(f.calories), 0);
  const totalProtein = foods.reduce((s, f) => s + toNum(f.protein), 0);
  const totalCarbs = foods.reduce((s, f) => s + toNum(f.carbs), 0);
  const totalFat = foods.reduce((s, f) => s + toNum(f.fat), 0);

  const goal = await getOrCreateGoals();

  res.json({
    date,
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFat,
    goalCalories: toNum(goal.calories),
    goalProtein: toNum(goal.protein),
    goalCarbs: toNum(goal.carbs),
    goalFat: toNum(goal.fat),
    mealCount: meals.length,
  });
});

router.get("/summary/weekly", async (_req, res) => {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }

  const allMeals = await db.select().from(mealsTable);
  const allFoods = await db.select().from(foodEntriesTable);

  const result = days.map((date) => {
    const dayMeals = allMeals.filter((m) => m.date === date);
    const dayMealIds = dayMeals.map((m) => m.id);
    const dayFoods = allFoods.filter((f) => dayMealIds.includes(f.mealId));

    return {
      date,
      totalCalories: dayFoods.reduce((s, f) => s + toNum(f.calories), 0),
      totalProtein: dayFoods.reduce((s, f) => s + toNum(f.protein), 0),
      totalCarbs: dayFoods.reduce((s, f) => s + toNum(f.carbs), 0),
      totalFat: dayFoods.reduce((s, f) => s + toNum(f.fat), 0),
    };
  });

  res.json(result);
});

export default router;
