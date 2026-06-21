import { pgTable, serial, text, numeric } from "drizzle-orm/pg-core";

export const mealTemplatesTable = pgTable("meal_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  time: text("time").notNull(),
  calories: numeric("calories", { precision: 10, scale: 2 }).notNull(),
  protein: numeric("protein", { precision: 10, scale: 2 }).notNull(),
  carbs: numeric("carbs", { precision: 10, scale: 2 }).notNull(),
  fat: numeric("fat", { precision: 10, scale: 2 }).notNull(),
});

export type MealTemplate = typeof mealTemplatesTable.$inferSelect;
