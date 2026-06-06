import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const generationsTable = pgTable("generations", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  workspaceId: integer("workspace_id"),
  idea: text("idea").notNull(),
  platform: text("platform").notNull(),
  style: text("style").notNull(),
  targetAudience: text("target_audience"),
  hook: text("hook").notNull(),
  videoIdea: text("video_idea").notNull(),
  script: text("script").notNull(),
  scenes: text("scenes").notNull(),
  caption: text("caption").notNull(),
  hashtags: text("hashtags").notNull(),
  viralScore: integer("viral_score").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertGenerationSchema = createInsertSchema(generationsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertGeneration = z.infer<typeof insertGenerationSchema>;
export type Generation = typeof generationsTable.$inferSelect;
