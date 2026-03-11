import { pgTable, text, serial, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const availabilityRulesTable = pgTable("availability_rules", {
  id: serial("id").primaryKey(),
  dayOfWeek: integer("day_of_week").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  slotDurationMinutes: integer("slot_duration_minutes").notNull().default(60),
  active: boolean("active").notNull().default(true),
});

export const availabilityOverridesTable = pgTable("availability_overrides", {
  id: serial("id").primaryKey(),
  date: text("date").notNull().unique(),
  available: boolean("available").notNull().default(false),
  customStartTime: text("custom_start_time"),
  customEndTime: text("custom_end_time"),
  reason: text("reason"),
});

export const insertAvailabilityRuleSchema = createInsertSchema(availabilityRulesTable).omit({ id: true });
export const insertAvailabilityOverrideSchema = createInsertSchema(availabilityOverridesTable).omit({ id: true });

export type InsertAvailabilityRule = z.infer<typeof insertAvailabilityRuleSchema>;
export type AvailabilityRule = typeof availabilityRulesTable.$inferSelect;
export type InsertAvailabilityOverride = z.infer<typeof insertAvailabilityOverrideSchema>;
export type AvailabilityOverride = typeof availabilityOverridesTable.$inferSelect;
