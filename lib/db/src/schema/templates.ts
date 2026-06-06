import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const templateCategoriesTable = pgTable("template_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  icon: text("icon"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const templatesTable = pgTable("templates", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").notNull().references(() => templateCategoriesTable.id, { onDelete: "cascade" }),
  createdBy: integer("created_by").references(() => usersTable.id),
  name: text("name").notNull(),
  description: text("description"),
  platform: text("platform").notNull(),
  hook: text("hook").notNull(),
  structure: text("structure").notNull(),
  cta: text("cta").notNull(),
  hashtags: text("hashtags").notNull().default("[]"),
  isPublic: boolean("is_public").notNull().default(true),
  usageCount: integer("usage_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const TEMPLATE_PLATFORMS = ["tiktok", "instagram", "youtube", "linkedin", "facebook", "podcast"] as const;
export type TemplatePlatform = typeof TEMPLATE_PLATFORMS[number];

export const insertTemplateCategorySchema = createInsertSchema(templateCategoriesTable).omit({ id: true, createdAt: true });
export const insertTemplateSchema = createInsertSchema(templatesTable).omit({ id: true, createdAt: true, updatedAt: true });

export type TemplateCategory = typeof templateCategoriesTable.$inferSelect;
export type InsertTemplateCategory = z.infer<typeof insertTemplateCategorySchema>;
export type Template = typeof templatesTable.$inferSelect;
export type InsertTemplate = z.infer<typeof insertTemplateSchema>;
