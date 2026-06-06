import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { generationsTable } from "./generations";

export const viralScoresTable = pgTable("viral_scores", {
  id: serial("id").primaryKey(),
  generationId: integer("generation_id").notNull().references(() => generationsTable.id, { onDelete: "cascade" }),
  overallScore: integer("overall_score").notNull(),
  hookStrength: integer("hook_strength").notNull(),
  retentionProbability: integer("retention_probability").notNull(),
  shareability: integer("shareability").notNull(),
  trendAlignment: integer("trend_alignment").notNull(),
  hookAnalysis: text("hook_analysis"),
  retentionAnalysis: text("retention_analysis"),
  shareabilityAnalysis: text("shareability_analysis"),
  trendAnalysis: text("trend_analysis"),
  recommendations: text("recommendations"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const VIRAL_SCORE_WEIGHTS = {
  hookStrength: 0.30,
  retentionProbability: 0.35,
  shareability: 0.25,
  trendAlignment: 0.10,
} as const;

export const insertViralScoreSchema = createInsertSchema(viralScoresTable).omit({ id: true, createdAt: true });
export type ViralScore = typeof viralScoresTable.$inferSelect;
export type InsertViralScore = z.infer<typeof insertViralScoreSchema>;
