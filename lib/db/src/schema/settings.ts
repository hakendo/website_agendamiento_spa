import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  siteName: text("site_name").notNull().default("Elecdom"),
  seoTitle: text("seo_title").notNull().default("Elecdom - Soluciones Eléctricas Certificadas"),
  seoDescription: text("seo_description").notNull().default("Soluciones eléctricas certificadas y mantención de circuitos eléctricos. Instalación, venta y mantenimiento de climatización."),
  seoKeywords: text("seo_keywords"),
  logoUrl: text("logo_url"),
  primaryFont: text("primary_font").notNull().default("Inter"),
  responseTime: text("response_time").notNull().default("2 horas"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  socialFacebook: text("social_facebook"),
  socialInstagram: text("social_instagram"),
  smtpHost: text("smtp_host"),
  smtpPort: integer("smtp_port"),
  smtpUser: text("smtp_user"),
  smtpPass: text("smtp_pass"),
  smtpFrom: text("smtp_from"),
  notifyEmail: text("notify_email"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true, updatedAt: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
