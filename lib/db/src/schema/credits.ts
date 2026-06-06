import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const creditsTable = pgTable("credits", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }).unique(),
  balance: integer("balance").notNull().default(0),
  lifetimeUsed: integer("lifetime_used").notNull().default(0),
  lastRefillAt: timestamp("last_refill_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const creditTransactionsTable = pgTable("credit_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  type: text("type").notNull(),
  action: text("action").notNull(),
  description: text("description"),
  referenceId: text("reference_id"),
  balanceAfter: integer("balance_after").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const CREDIT_COSTS = {
  GENERATE_CONTENT: 1,
  ANALYZE_CONTENT: 2,
  TREND_RESEARCH: 5,
  COMPETITOR_ANALYSIS: 10,
} as const;

export const insertCreditsSchema = createInsertSchema(creditsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCreditTransactionSchema = createInsertSchema(creditTransactionsTable).omit({ id: true, createdAt: true });

export type Credits = typeof creditsTable.$inferSelect;
export type InsertCredits = z.infer<typeof insertCreditsSchema>;
export type CreditTransaction = typeof creditTransactionsTable.$inferSelect;
export type InsertCreditTransaction = z.infer<typeof insertCreditTransactionSchema>;
