import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db, mealsTable, foodEntriesTable } from "@workspace/db";
import {
  CreateMealBody,
  UpdateMealParams,
  UpdateMealBody,
  DeleteMealParams,
  GetMealsQueryParams,
  AddFoodToMealParams,
  AddFoodToMealBody,
  UpdateFoodEntryParams,
  UpdateFoodEntryBody,
  DeleteFoodEntryParams,
} from "@workspace/api-zod";

const router = Router();

function toNum(v: unknown): number {
  return Number(v ?? 0);
}

router.get("/meals", async (req, res) => {
  const parsed = GetMealsQueryParams.safeParse(req.query);
  const date = parsed.success && parsed.data.date ? parsed.data.date : new Date().toISOString().slice(0, 10);

  const meals = await db.select().from(mealsTable).where(eq(mealsTable.date, date));
  const foods = await db.select().from(foodEntriesTable);

  const result = meals.map((meal) => {
    const mealFoods = foods.filter((f) => f.mealId === meal.id);
    const totalCalories = mealFoods.reduce((s, f) => s + toNum(f.calories), 0);
    const totalProtein = mealFoods.reduce((s, f) => s + toNum(f.protein), 0);
    const totalCarbs = mealFoods.reduce((s, f) => s + toNum(f.carbs), 0);
    const totalFat = mealFoods.reduce((s, f) => s + toNum(f.fat), 0);
    return {
      ...meal,
      foods: mealFoods.map((f) => ({
        ...f,
        servingSize: toNum(f.servingSize),
        calories: toNum(f.calories),
        protein: toNum(f.protein),
        carbs: toNum(f.carbs),
        fat: toNum(f.fat),
      })),
      totalCalories,
      totalProtein,
      totalCarbs,
      totalFat,
    };
  });

  res.json(result);
});

router.post("/meals", async (req, res) => {
  const parsed = CreateMealBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [meal] = await db.insert(mealsTable).values(parsed.data).returning();
  res.status(201).json({ ...meal, foods: [], totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 });
});

router.patch("/meals/:id", async (req, res) => {
  const paramParsed = UpdateMealParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateMealBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [meal] = await db
    .update(mealsTable)
    .set(bodyParsed.data)
    .where(eq(mealsTable.id, paramParsed.data.id))
    .returning();
  if (!meal) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const foods = await db.select().from(foodEntriesTable).where(eq(foodEntriesTable.mealId, meal.id));
  const totalCalories = foods.reduce((s, f) => s + toNum(f.calories), 0);
  const totalProtein = foods.reduce((s, f) => s + toNum(f.protein), 0);
  const totalCarbs = foods.reduce((s, f) => s + toNum(f.carbs), 0);
  const totalFat = foods.reduce((s, f) => s + toNum(f.fat), 0);
  res.json({
    ...meal,
    foods: foods.map((f) => ({
      ...f,
      servingSize: toNum(f.servingSize),
      calories: toNum(f.calories),
      protein: toNum(f.protein),
      carbs: toNum(f.carbs),
      fat: toNum(f.fat),
    })),
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFat,
  });
});

router.delete("/meals/:id", async (req, res) => {
  const paramParsed = DeleteMealParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(mealsTable).where(eq(mealsTable.id, paramParsed.data.id));
  res.status(204).send();
});

router.post("/meals/:id/foods", async (req, res) => {
  const paramParsed = AddFoodToMealParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = AddFoodToMealBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [food] = await db
    .insert(foodEntriesTable)
    .values({ mealId: paramParsed.data.id, ...bodyParsed.data })
    .returning();
  res.status(201).json({
    ...food,
    servingSize: toNum(food.servingSize),
    calories: toNum(food.calories),
    protein: toNum(food.protein),
    carbs: toNum(food.carbs),
    fat: toNum(food.fat),
  });
});

router.patch("/meals/:id/foods/:foodId", async (req, res) => {
  const paramParsed = UpdateFoodEntryParams.safeParse({
    id: Number(req.params.id),
    foodId: Number(req.params.foodId),
  });
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const bodyParsed = UpdateFoodEntryBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [food] = await db
    .update(foodEntriesTable)
    .set(bodyParsed.data)
    .where(
      and(
        eq(foodEntriesTable.id, paramParsed.data.foodId),
        eq(foodEntriesTable.mealId, paramParsed.data.id)
      )
    )
    .returning();
  if (!food) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    ...food,
    servingSize: toNum(food.servingSize),
    calories: toNum(food.calories),
    protein: toNum(food.protein),
    carbs: toNum(food.carbs),
    fat: toNum(food.fat),
  });
});

router.delete("/meals/:id/foods/:foodId", async (req, res) => {
  const paramParsed = DeleteFoodEntryParams.safeParse({
    id: Number(req.params.id),
    foodId: Number(req.params.foodId),
  });
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  await db
    .delete(foodEntriesTable)
    .where(
      and(
        eq(foodEntriesTable.id, paramParsed.data.foodId),
        eq(foodEntriesTable.mealId, paramParsed.data.id)
      )
    );
  res.status(204).send();
});

export default router;
