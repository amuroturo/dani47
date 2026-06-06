# Production Deployment Checklist — v1.0.0

## Pre-Deployment

### 1. Environment Variables

Copy `.env.example` to `.env` and fill in all values.

| Variable | Required | Notes |
|----------|----------|-------|
| `DATABASE_URL` | **Yes** | PostgreSQL connection string (`postgresql://user:pass@host:5432/viralcontent`) |
| `CLERK_PUBLISHABLE_KEY` | **Yes** | From [Clerk Dashboard](https://dashboard.clerk.com) → API Keys |
| `CLERK_SECRET_KEY` | **Yes** | From Clerk Dashboard → API Keys |
| `VITE_CLERK_PUBLISHABLE_KEY` | **Yes** | Same as `CLERK_PUBLISHABLE_KEY` (used by Vite at build time) |
| `OPENAI_API_KEY` | Optional | AI features return 503 when missing; server still boots |
| `STRIPE_SECRET_KEY` | Optional | Required for payment processing |
| `STRIPE_WEBHOOK_SECRET` | Optional | Required for Stripe webhook verification |
| `PAYPAL_CLIENT_ID` | Optional | Required for PayPal billing |
| `PAYPAL_CLIENT_SECRET` | Optional | Required for PayPal billing |
| `PAYPAL_WEBHOOK_ID` | Optional | Required for PayPal webhook verification |
| `PORT` | Optional | Backend port (default: 3000) |
| `NODE_ENV` | Optional | Set to `production` for production |
| `LOG_LEVEL` | Optional | Pino log level (default: `info`) |
| `VITE_CLERK_PROXY_URL` | Optional | Only for custom domain Clerk proxy |

### 2. Database Migration

```bash
# Create the database
createdb viralcontent

# Push schema (all 24 tables)
cd lib/db
DATABASE_URL=postgresql://user:pass@host:5432/viralcontent pnpm drizzle-kit push
```

**Verify:** Run `\dt` in psql — should show 24 tables.

### 3. Seed Data

```sql
-- Subscription plans (required for billing)
INSERT INTO subscription_plans (name, slug, monthly_price, annual_price, credits_per_month, max_team_members, features, sort_order) VALUES
('Free', 'free', 0, 0, 10, 1, '["10 credits/month", "Basic content generation", "Community support"]', 0),
('Starter', 'starter', 19, 190, 100, 3, '["100 credits/month", "All content tools", "Viral score engine", "Template marketplace", "Email support"]', 1),
('Pro', 'pro', 49, 490, 500, 10, '["500 credits/month", "Everything in Starter", "Trend hunter", "Competitor analysis", "Content calendar", "Auto repurposing", "Priority support"]', 2),
('Agency', 'agency', 149, 1490, 2000, 25, '["2000 credits/month", "Everything in Pro", "Team workspace (25 members)", "Custom templates", "API access", "Dedicated account manager", "White-label reports"]', 3);

-- Template categories (required for template marketplace)
INSERT INTO template_categories (name, slug, icon, sort_order) VALUES
('TikTok', 'tiktok', 'video', 0),
('Instagram', 'instagram', 'instagram', 1),
('YouTube', 'youtube', 'youtube', 2),
('LinkedIn', 'linkedin', 'linkedin', 3),
('Facebook', 'facebook', 'facebook', 4),
('Podcast', 'podcast', 'podcast', 5);
```

### 4. Stripe Webhook Configuration

1. Go to [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/webhooks)
2. Add endpoint: `https://yourdomain.com/api/billing/webhook/stripe`
3. Subscribe to events:
   - `invoice.paid`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Copy the webhook signing secret → set as `STRIPE_WEBHOOK_SECRET`

### 5. PayPal Webhook Configuration (Optional)

1. Go to [PayPal Developer Dashboard → Webhooks](https://developer.paypal.com/dashboard/applications)
2. Add webhook URL: `https://yourdomain.com/api/billing/webhook/paypal`
3. Subscribe to events:
   - `BILLING.SUBSCRIPTION.ACTIVATED`
   - `BILLING.SUBSCRIPTION.CANCELLED`
   - `PAYMENT.SALE.COMPLETED`
4. Copy the webhook ID → set as `PAYPAL_WEBHOOK_ID`

### 6. Clerk Authentication Setup

1. Create a Clerk application at [dashboard.clerk.com](https://dashboard.clerk.com)
2. Configure sign-in methods (email, Google, GitHub, etc.)
3. Copy Publishable Key and Secret Key
4. Set frontend allowed origins to your production domain
5. (Optional) Configure Clerk Proxy for custom domains via `VITE_CLERK_PROXY_URL`

### 7. OpenAI Fallback Behavior

- **With `OPENAI_API_KEY` set:** All AI features work (content generation, viral scoring, trends, competitor analysis, calendar generation, repurposing)
- **Without `OPENAI_API_KEY`:** Server boots normally. AI endpoints return `503 Service Unavailable` with message: "AI features are unavailable — OPENAI_API_KEY is not configured." Non-AI routes (billing, credits, workspaces, templates CRUD, notifications) work normally.

## Build & Deploy

```bash
# Install dependencies
pnpm install

# Build backend
cd artifacts/api-server && pnpm run build

# Build frontend (set VITE_CLERK_PUBLISHABLE_KEY at build time)
cd artifacts/viralcontent && VITE_CLERK_PUBLISHABLE_KEY=pk_live_... pnpm run build

# Start backend
cd artifacts/api-server && NODE_ENV=production node dist/index.mjs

# Serve frontend static files
# Point your web server (nginx, Caddy, etc.) to: artifacts/viralcontent/dist/public/
```

## Post-Deployment Verification

- [ ] `GET /api/healthz` returns `{"status":"ok"}`
- [ ] Clerk login/signup works
- [ ] Dashboard loads after authentication
- [ ] Billing page shows 4 plans with correct pricing
- [ ] Database has 24 tables (`\dt` in psql)
- [ ] (If OpenAI configured) Content generation returns results
- [ ] (If Stripe configured) Subscription checkout completes
- [ ] Rate limiter returns 429 after threshold

## Monitoring

- **Logs:** Pino JSON format — pipe to your log aggregator (Datadog, Logtail, etc.)
- **Audit trail:** All mutations in `audit_logs` table
- **Rate limits:** Monitor 429 responses
- **Credits:** Monitor `credit_transactions` for usage
