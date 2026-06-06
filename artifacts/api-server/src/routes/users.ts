import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, creditsTable, creditTransactionsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// POST /users/sync — sync Clerk user to database
router.post("/users/sync", requireAuth, async (req, res): Promise<void> => {
  const clerkId = getUserId(req);
  const { email, name, avatarUrl } = req.body as {
    email: string;
    name?: string;
    avatarUrl?: string;
  };

  if (!email) {
    res.status(400).json({ error: "Email is required" });
    return;
  }

  // Upsert user
  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, clerkId))
    .limit(1);

  if (existing[0]) {
    const [updated] = await db
      .update(usersTable)
      .set({ email, name: name ?? null, avatarUrl: avatarUrl ?? null })
      .where(eq(usersTable.clerkId, clerkId))
      .returning();
    res.json(updated);
    return;
  }

  const [user] = await db
    .insert(usersTable)
    .values({ clerkId, email, name: name ?? null, avatarUrl: avatarUrl ?? null })
    .returning();

  // Give new user signup bonus credits
  await db.insert(creditsTable).values({
    userId: user.id,
    balance: 10,
  });

  await db.insert(creditTransactionsTable).values({
    userId: user.id,
    amount: 10,
    type: "credit",
    action: "SIGNUP_BONUS",
    description: "Welcome bonus credits",
    balanceAfter: 10,
  });

  res.status(201).json(user);
});

// GET /users/me — get current user profile
router.get("/users/me", requireAuth, async (req, res): Promise<void> => {
  const clerkId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, clerkId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(user);
});

// PATCH /users/me — update user profile
router.patch("/users/me", requireAuth, async (req, res): Promise<void> => {
  const clerkId = getUserId(req);
  const updates = req.body as { name?: string; avatarUrl?: string; onboardingCompleted?: boolean };

  const [user] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.clerkId, clerkId))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(user);
});

export default router;
