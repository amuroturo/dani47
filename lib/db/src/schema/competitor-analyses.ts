import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const competitorAnalysesTable = pgTable("competitor_analyses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  profileUrl: text("profile_url").notNull(),
  profileName: text("profile_name"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const competitorReportsTable = pgTable("competitor_reports", {
  id: serial("id").primaryKey(),
  analysisId: integer("analysis_id").notNull().references(() => competitorAnalysesTable.id, { onDelete: "cascade" }),
  topPerformingContent: text("top_performing_content").notNull().default("[]"),
  postingFrequency: text("posting_frequency"),
  commonHooks: text("common_hooks").notNull().default("[]"),
  contentGaps: text("content_gaps").notNull().default("[]"),
  recommendedStrategy: text("recommended_strategy"),
  summary: text("summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCompetitorAnalysisSchema = createInsertSchema(competitorAnalysesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCompetitorReportSchema = createInsertSchema(competitorReportsTable).omit({ id: true, createdAt: true });

export type CompetitorAnalysis = typeof competitorAnalysesTable.$inferSelect;
export type InsertCompetitorAnalysis = z.infer<typeof insertCompetitorAnalysisSchema>;
export type CompetitorReport = typeof competitorReportsTable.$inferSelect;
export type InsertCompetitorReport = z.infer<typeof insertCompetitorReportSchema>;
