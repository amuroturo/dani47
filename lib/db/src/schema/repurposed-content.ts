import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { generationsTable } from "./generations";

export const repurposedContentTable = pgTable("repurposed_content", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  sourceGenerationId: integer("source_generation_id").notNull().references(() => generationsTable.id, { onDelete: "cascade" }),
  sourcePlatform: text("source_platform").notNull(),
  targetPlatform: text("target_platform").notNull(),
  hook: text("hook").notNull(),
  content: text("content").notNull(),
  caption: text("caption"),
  hashtags: text("hashtags").default("[]"),
  cta: text("cta"),
  platformNotes: text("platform_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const REPURPOSE_TARGETS = ["instagram_reel", "youtube_short", "linkedin_post", "facebook_post", "x_thread"] as const;
export type RepurposeTarget = typeof REPURPOSE_TARGETS[number];

export const insertRepurposedContentSchema = createInsertSchema(repurposedContentTable).omit({ id: true, createdAt: true });
export type RepurposedContent = typeof repurposedContentTable.$inferSelect;
export type InsertRepurposedContent = z.infer<typeof insertRepurposedContentSchema>;
