import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import {
  db,
  subscriptionPlansTable,
  subscriptionsTable,
  invoicesTable,
  usersTable,
  creditsTable,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// GET /billing/plans — list all active subscription plans
router.get("/billing/plans", async (_req, res): Promise<void> => {
  const plans = await db
    .select()
    .from(subscriptionPlansTable)
    .where(eq(subscriptionPlansTable.isActive, true))
    .orderBy(subscriptionPlansTable.sortOrder);
  res.json(plans);
});

// GET /billing/subscription — get current user's subscription
router.get("/billing/subscription", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const user = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId))
    .limit(1);

  if (!user[0]) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [subscription] = await db
    .select()
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.userId, user[0].id))
    .orderBy(desc(subscriptionsTable.createdAt))
    .limit(1);

  if (!subscription) {
    res.json({ subscription: null, plan: null });
    return;
  }

  const [plan] = await db
    .select()
    .from(subscriptionPlansTable)
    .where(eq(subscriptionPlansTable.id, subscription.planId));

  res.json({ subscription, plan });
});

// POST /billing/subscribe — create or update a subscription
router.post("/billing/subscribe", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { planSlug, billingCycle, provider } = req.body as {
    planSlug: string;
    billingCycle: "monthly" | "annual";
    provider: "stripe" | "paypal";
  };

  if (!planSlug || !billingCycle || !provider) {
    res.status(400).json({ error: "planSlug, billingCycle, and provider are required" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [plan] = await db
    .select()
    .from(subscriptionPlansTable)
    .where(eq(subscriptionPlansTable.slug, planSlug));

  if (!plan) {
    res.status(404).json({ error: "Plan not found" });
    return;
  }

  // Cancel existing active subscription if any
  await db
    .update(subscriptionsTable)
    .set({ status: "canceled", canceledAt: new Date() })
    .where(eq(subscriptionsTable.userId, user.id));

  const now = new Date();
  const periodEnd = new Date(now);
  if (billingCycle === "monthly") {
    periodEnd.setMonth(periodEnd.getMonth() + 1);
  } else {
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  }

  const [subscription] = await db
    .insert(subscriptionsTable)
    .values({
      userId: user.id,
      planId: plan.id,
      status: "active",
      billingCycle,
      provider,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
    })
    .returning();

  // Create invoice
  const amount = billingCycle === "monthly" ? plan.monthlyPrice : plan.annualPrice;
  await db.insert(invoicesTable).values({
    userId: user.id,
    subscriptionId: subscription.id,
    amount,
    currency: "usd",
    status: "paid",
    paidAt: now,
  });

  // Set credits based on plan
  const existingCredits = await db
    .select()
    .from(creditsTable)
    .where(eq(creditsTable.userId, user.id))
    .limit(1);

  if (existingCredits[0]) {
    await db
      .update(creditsTable)
      .set({ balance: plan.creditsPerMonth, lastRefillAt: now })
      .where(eq(creditsTable.userId, user.id));
  } else {
    await db.insert(creditsTable).values({
      userId: user.id,
      balance: plan.creditsPerMonth,
      lastRefillAt: now,
    });
  }

  res.json({ subscription, plan });
});

// POST /billing/cancel — cancel subscription at period end
router.post("/billing/cancel", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [subscription] = await db
    .update(subscriptionsTable)
    .set({ cancelAtPeriodEnd: true })
    .where(eq(subscriptionsTable.userId, user.id))
    .returning();

  if (!subscription) {
    res.status(404).json({ error: "No active subscription found" });
    return;
  }

  res.json({ subscription });
});

// POST /billing/upgrade — upgrade/downgrade plan
router.post("/billing/upgrade", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { planSlug, billingCycle } = req.body as {
    planSlug: string;
    billingCycle: "monthly" | "annual";
  };

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [plan] = await db
    .select()
    .from(subscriptionPlansTable)
    .where(eq(subscriptionPlansTable.slug, planSlug));

  if (!plan) {
    res.status(404).json({ error: "Plan not found" });
    return;
  }

  // Cancel old subscription
  await db
    .update(subscriptionsTable)
    .set({ status: "canceled", canceledAt: new Date() })
    .where(eq(subscriptionsTable.userId, user.id));

  const now = new Date();
  const periodEnd = new Date(now);
  if (billingCycle === "monthly") {
    periodEnd.setMonth(periodEnd.getMonth() + 1);
  } else {
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  }

  const [subscription] = await db
    .insert(subscriptionsTable)
    .values({
      userId: user.id,
      planId: plan.id,
      status: "active",
      billingCycle,
      provider: "stripe",
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
    })
    .returning();

  // Update credits
  await db
    .update(creditsTable)
    .set({ balance: plan.creditsPerMonth, lastRefillAt: now })
    .where(eq(creditsTable.userId, user.id));

  res.json({ subscription, plan });
});

// GET /billing/invoices — get user's invoice history
router.get("/billing/invoices", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const invoices = await db
    .select()
    .from(invoicesTable)
    .where(eq(invoicesTable.userId, user.id))
    .orderBy(desc(invoicesTable.createdAt));

  res.json(invoices);
});

// POST /billing/webhook/stripe — Stripe webhook handler
router.post("/billing/webhook/stripe", async (req, res): Promise<void> => {
  const sig = req.headers["stripe-signature"];
  if (!sig) {
    res.status(400).json({ error: "Missing stripe-signature header" });
    return;
  }

  // In production, verify the webhook signature using Stripe SDK
  // const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  const event = req.body as { type: string; data: { object: Record<string, unknown> } };

  switch (event.type) {
    case "invoice.paid": {
      const invoice = event.data.object;
      const stripeSubId = invoice.subscription as string;
      if (stripeSubId) {
        const [sub] = await db
          .select()
          .from(subscriptionsTable)
          .where(eq(subscriptionsTable.stripeSubscriptionId, stripeSubId));
        if (sub) {
          await db.insert(invoicesTable).values({
            userId: sub.userId,
            subscriptionId: sub.id,
            stripeInvoiceId: invoice.id as string,
            amount: String(((invoice.amount_paid as number) ?? 0) / 100),
            currency: (invoice.currency as string) ?? "usd",
            status: "paid",
            paidAt: new Date(),
            invoiceUrl: invoice.hosted_invoice_url as string,
            invoicePdf: invoice.invoice_pdf as string,
          });
        }
      }
      break;
    }
    case "customer.subscription.updated": {
      const subscription = event.data.object;
      await db
        .update(subscriptionsTable)
        .set({
          status: subscription.status as string,
          cancelAtPeriodEnd: subscription.cancel_at_period_end as boolean,
          currentPeriodEnd: new Date((subscription.current_period_end as number) * 1000),
        })
        .where(eq(subscriptionsTable.stripeSubscriptionId, subscription.id as string));
      break;
    }
    case "customer.subscription.deleted": {
      const subscription = event.data.object;
      await db
        .update(subscriptionsTable)
        .set({ status: "canceled", canceledAt: new Date() })
        .where(eq(subscriptionsTable.stripeSubscriptionId, subscription.id as string));
      break;
    }
  }

  res.json({ received: true });
});

// POST /billing/webhook/paypal — PayPal webhook handler
router.post("/billing/webhook/paypal", async (req, res): Promise<void> => {
  const event = req.body as { event_type: string; resource: Record<string, unknown> };

  switch (event.event_type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED": {
      const resource = event.resource;
      await db
        .update(subscriptionsTable)
        .set({ status: "active" })
        .where(eq(subscriptionsTable.paypalSubscriptionId, resource.id as string));
      break;
    }
    case "BILLING.SUBSCRIPTION.CANCELLED": {
      const resource = event.resource;
      await db
        .update(subscriptionsTable)
        .set({ status: "canceled", canceledAt: new Date() })
        .where(eq(subscriptionsTable.paypalSubscriptionId, resource.id as string));
      break;
    }
    case "PAYMENT.SALE.COMPLETED": {
      const resource = event.resource;
      const paypalSubId = resource.billing_agreement_id as string;
      if (paypalSubId) {
        const [sub] = await db
          .select()
          .from(subscriptionsTable)
          .where(eq(subscriptionsTable.paypalSubscriptionId, paypalSubId));
        if (sub) {
          await db.insert(invoicesTable).values({
            userId: sub.userId,
            subscriptionId: sub.id,
            paypalTransactionId: resource.id as string,
            amount: ((resource.amount as Record<string, unknown>)?.total as string) ?? "0",
            currency: ((resource.amount as Record<string, unknown>)?.currency as string) ?? "usd",
            status: "paid",
            paidAt: new Date(),
          });
        }
      }
      break;
    }
  }

  res.json({ received: true });
});

export default router;
