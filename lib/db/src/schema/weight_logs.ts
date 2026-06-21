import { pgTable, serial, numeric, text, date, timestamp } from "drizzle-orm/pg-core";

export const weightLogsTable = pgTable("weight_logs", {
  id: serial("id").primaryKey(),
  date: date("date").notNull().unique(),
  weightKg: numeric("weight_kg", { precision: 5, scale: 2 }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type WeightLog = typeof weightLogsTable.$inferSelect;
