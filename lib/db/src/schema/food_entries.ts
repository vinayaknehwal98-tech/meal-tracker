import { pgTable, serial, integer, text, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { mealsTable } from "./meals";

export const foodEntriesTable = pgTable("food_entries", {
  id: serial("id").primaryKey(),
  mealId: integer("meal_id").notNull().references(() => mealsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  servingSize: numeric("serving_size", { precision: 10, scale: 2 }).notNull(),
  unit: text("unit").notNull(),
  calories: numeric("calories", { precision: 10, scale: 2 }).notNull(),
  protein: numeric("protein", { precision: 10, scale: 2 }).notNull(),
  carbs: numeric("carbs", { precision: 10, scale: 2 }).notNull(),
  fat: numeric("fat", { precision: 10, scale: 2 }).notNull(),
});

export const insertFoodEntrySchema = createInsertSchema(foodEntriesTable).omit({ id: true });
export type InsertFoodEntry = z.infer<typeof insertFoodEntrySchema>;
export type FoodEntry = typeof foodEntriesTable.$inferSelect;
