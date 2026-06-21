import { pgTable, serial, integer, text } from "drizzle-orm/pg-core";
import { mealTemplatesTable } from "./meal_templates";

export const foodItemsTable = pgTable("food_items", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").notNull().references(() => mealTemplatesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  amount: text("amount").notNull(),
  unit: text("unit").notNull(),
});

export type FoodItem = typeof foodItemsTable.$inferSelect;
