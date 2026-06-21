import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { mealTemplatesTable } from "./meal_templates";

export const completionsTable = pgTable("completions", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").notNull().references(() => mealTemplatesTable.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

export type Completion = typeof completionsTable.$inferSelect;
