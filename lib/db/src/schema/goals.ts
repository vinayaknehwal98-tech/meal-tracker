import { pgTable, serial, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const goalsTable = pgTable("goals", {
  id: serial("id").primaryKey(),
  calories: numeric("calories", { precision: 10, scale: 2 }).notNull(),
  protein: numeric("protein", { precision: 10, scale: 2 }).notNull(),
  carbs: numeric("carbs", { precision: 10, scale: 2 }).notNull(),
  fat: numeric("fat", { precision: 10, scale: 2 }).notNull(),
});

export const insertGoalSchema = createInsertSchema(goalsTable).omit({ id: true });
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goalsTable.$inferSelect;
