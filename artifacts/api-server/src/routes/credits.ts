import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import {
  db,
  creditsTable,
  creditTransactionsTable,
  usersTable,
  CREDIT_COSTS,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// GET /credits — get current user's credit balance
router.get("/credits", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [credits] = await db
    .select()
    .from(creditsTable)
    .where(eq(creditsTable.userId, user.id));

  res.json({
    balance: credits?.balance ?? 0,
    lifetimeUsed: credits?.lifetimeUsed ?? 0,
    lastRefillAt: credits?.lastRefillAt ?? null,
    costs: CREDIT_COSTS,
  });
});

// GET /credits/transactions — get credit transaction history
router.get("/credits/transactions", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const limit = Math.min(parseInt(String(req.query.limit ?? "50"), 10), 100);

  const transactions = await db
    .select()
    .from(creditTransactionsTable)
    .where(eq(creditTransactionsTable.userId, user.id))
    .orderBy(desc(creditTransactionsTable.createdAt))
    .limit(limit);

  res.json(transactions);
});

export async function deductCredits(
  internalUserId: number,
  action: keyof typeof CREDIT_COSTS,
  description: string,
  referenceId?: string,
): Promise<{ success: boolean; balance: number; error?: string }> {
  const cost = CREDIT_COSTS[action];

  const [credits] = await db
    .select()
    .from(creditsTable)
    .where(eq(creditsTable.userId, internalUserId));

  if (!credits || credits.balance < cost) {
    return {
      success: false,
      balance: credits?.balance ?? 0,
      error: `Insufficient credits. Required: ${cost}, Available: ${credits?.balance ?? 0}`,
    };
  }

  const newBalance = credits.balance - cost;

  await db
    .update(creditsTable)
    .set({
      balance: newBalance,
      lifetimeUsed: credits.lifetimeUsed + cost,
    })
    .where(eq(creditsTable.userId, internalUserId));

  await db.insert(creditTransactionsTable).values({
    userId: internalUserId,
    amount: -cost,
    type: "debit",
    action,
    description,
    referenceId,
    balanceAfter: newBalance,
  });

  return { success: true, balance: newBalance };
}

export async function getOrCreateUserCredits(internalUserId: number): Promise<number> {
  const [existing] = await db
    .select()
    .from(creditsTable)
    .where(eq(creditsTable.userId, internalUserId));

  if (existing) return existing.balance;

  // Free plan: 10 credits on registration
  const [created] = await db
    .insert(creditsTable)
    .values({ userId: internalUserId, balance: 10 })
    .returning();

  await db.insert(creditTransactionsTable).values({
    userId: internalUserId,
    amount: 10,
    type: "credit",
    action: "SIGNUP_BONUS",
    description: "Welcome bonus credits",
    balanceAfter: 10,
  });

  return created.balance;
}

export default router;
