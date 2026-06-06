import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const trendsTable = pgTable("trends", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  source: text("source").notNull(),
  category: text("category"),
  trendingTopics: text("trending_topics").notNull().default("[]"),
  trendingKeywords: text("trending_keywords").notNull().default("[]"),
  contentIdeas: text("content_ideas").notNull().default("[]"),
  hooks: text("hooks").notNull().default("[]"),
  hashtags: text("hashtags").notNull().default("[]"),
  rawData: text("raw_data"),
  region: text("region").default("US"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const trendKeywordsTable = pgTable("trend_keywords", {
  id: serial("id").primaryKey(),
  trendId: integer("trend_id").notNull().references(() => trendsTable.id, { onDelete: "cascade" }),
  keyword: text("keyword").notNull(),
  volume: integer("volume"),
  growth: integer("growth"),
  source: text("source").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTrendSchema = createInsertSchema(trendsTable).omit({ id: true, createdAt: true });
export const insertTrendKeywordSchema = createInsertSchema(trendKeywordsTable).omit({ id: true, createdAt: true });

export type Trend = typeof trendsTable.$inferSelect;
export type InsertTrend = z.infer<typeof insertTrendSchema>;
export type TrendKeyword = typeof trendKeywordsTable.$inferSelect;
export type InsertTrendKeyword = z.infer<typeof insertTrendKeywordSchema>;
