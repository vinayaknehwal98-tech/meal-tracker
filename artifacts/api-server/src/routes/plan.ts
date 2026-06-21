import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, mealTemplatesTable, foodItemsTable } from "@workspace/db";
import { UpdateMealTemplateParams, UpdateMealTemplateBody } from "@workspace/api-zod";

const router = Router();

const SEED_DATA = [
  {
    name: "Breakfast",
    time: "09:00",
    calories: "950",
    protein: "33",
    carbs: "145",
    fat: "18",
    items: [
      { name: "Oats", amount: "100", unit: "g" },
      { name: "Milk", amount: "600", unit: "ml" },
      { name: "Banana", amount: "3", unit: "pcs" },
      { name: "Peanut Butter", amount: "30", unit: "g" },
    ],
  },
  {
    name: "Lunch",
    time: "13:00",
    calories: "820",
    protein: "31",
    carbs: "110",
    fat: "14",
    items: [
      { name: "Roti", amount: "120", unit: "g" },
      { name: "Dal", amount: "250", unit: "g" },
      { name: "Eggs", amount: "3", unit: "pcs" },
      { name: "Vegetables", amount: "250", unit: "g" },
      { name: "Ghee", amount: "10", unit: "g" },
    ],
  },
  {
    name: "Evening Snack",
    time: "17:30",
    calories: "280",
    protein: "11",
    carbs: "28",
    fat: "10",
    items: [
      { name: "Curd", amount: "250", unit: "g" },
      { name: "Banana", amount: "1", unit: "pc" },
      { name: "Almonds", amount: "6", unit: "g" },
      { name: "Walnuts", amount: "10", unit: "g" },
    ],
  },
  {
    name: "Pre-Workout",
    time: "19:00",
    calories: "520",
    protein: "34",
    carbs: "60",
    fat: "12",
    items: [
      { name: "Whey Protein", amount: "1", unit: "scoop" },
      { name: "Milk", amount: "300", unit: "ml" },
      { name: "Banana", amount: "2", unit: "pcs" },
      { name: "Peanut Butter", amount: "15", unit: "g" },
    ],
  },
  {
    name: "Dinner",
    time: "21:30",
    calories: "750",
    protein: "40",
    carbs: "95",
    fat: "18",
    items: [
      { name: "Roti", amount: "3", unit: "pcs" },
      { name: "Dal", amount: "200", unit: "g" },
      { name: "Eggs", amount: "3", unit: "pcs" },
      { name: "Vegetables", amount: "250", unit: "g" },
      { name: "Ghee", amount: "8", unit: "g" },
      { name: "Banana", amount: "1", unit: "pc" },
    ],
  },
];

async function ensureSeeded() {
  const existing = await db.select().from(mealTemplatesTable);
  if (existing.length > 0) return;
  for (const meal of SEED_DATA) {
    const { items, ...templateData } = meal;
    const [tmpl] = await db.insert(mealTemplatesTable).values(templateData).returning();
    await db.insert(foodItemsTable).values(items.map((i) => ({ ...i, templateId: tmpl.id })));
  }
}

function toNum(v: unknown): number {
  return Number(v ?? 0);
}

async function getTemplatesWithItems() {
  await ensureSeeded();
  const templates = await db.select().from(mealTemplatesTable);
  const items = await db.select().from(foodItemsTable);
  return templates.map((t) => ({
    ...t,
    calories: toNum(t.calories),
    protein: toNum(t.protein),
    carbs: toNum(t.carbs),
    fat: toNum(t.fat),
    items: items.filter((i) => i.templateId === t.id),
  }));
}

router.get("/plan", async (_req, res) => {
  const data = await getTemplatesWithItems();
  res.json(data);
});

router.patch("/plan/:id", async (req, res) => {
  const paramParsed = UpdateMealTemplateParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const bodyParsed = UpdateMealTemplateBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { items, ...fields } = bodyParsed.data;

  const [updated] = await db
    .update(mealTemplatesTable)
    .set(fields)
    .where(eq(mealTemplatesTable.id, paramParsed.data.id))
    .returning();

  if (!updated) { res.status(404).json({ error: "Not found" }); return; }

  if (items !== undefined) {
    await db.delete(foodItemsTable).where(eq(foodItemsTable.templateId, updated.id));
    if (items.length > 0) {
      await db.insert(foodItemsTable).values(items.map((i) => ({ ...i, templateId: updated.id })));
    }
  }

  const allItems = await db.select().from(foodItemsTable).where(eq(foodItemsTable.templateId, updated.id));
  res.json({
    ...updated,
    calories: toNum(updated.calories),
    protein: toNum(updated.protein),
    carbs: toNum(updated.carbs),
    fat: toNum(updated.fat),
    items: allItems,
  });
});

export default router;
