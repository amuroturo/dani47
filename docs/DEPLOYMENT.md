# Deployment Guide

## Prerequisites

- Node.js 18+
- pnpm 9+
- PostgreSQL 15+
- Clerk account (authentication)
- OpenAI API key
- Stripe account (billing)
- PayPal developer account (optional)

## Environment Variables

### Backend (`artifacts/api-server/.env`)

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/viralcontent

# Clerk
CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...

# OpenAI
OPENAI_API_KEY=sk-...

# Stripe (optional)
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...

# PayPal (optional)
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_WEBHOOK_ID=...

# Server
PORT=3001
NODE_ENV=production
```

### Frontend (`artifacts/viralcontent/.env`)

```bash
VITE_CLERK_PUBLISHABLE_KEY=pk_...
VITE_CLERK_PROXY_URL=  # optional
```

## Local Development

```bash
# 1. Install dependencies
pnpm install

# 2. Set up PostgreSQL
createdb viralcontent

# 3. Run database migrations
cd lib/db
pnpm drizzle-kit push

# 4. Seed subscription plans (optional)
pnpm tsx scripts/seed-plans.ts

# 5. Start development servers
pnpm dev
```

## Production Build

```bash
# Build all packages
pnpm build

# Start backend
cd artifacts/api-server
node dist/index.js

# Serve frontend (static files)
# Point your web server to artifacts/viralcontent/dist/
```

## Docker (Recommended)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm install -g pnpm && pnpm install && pnpm build
EXPOSE 3001
CMD ["node", "artifacts/api-server/dist/index.js"]
```

## Database Setup

### Initial Schema Push

```bash
cd lib/db
pnpm drizzle-kit push
```

### Seed Default Plans

```sql
INSERT INTO subscription_plans (name, slug, monthly_price, annual_price, credits_per_month, max_team_members, features, sort_order) VALUES
('Free', 'free', 0, 0, 10, 1, '["10 credits/month", "Basic content generation", "Community support"]', 0),
('Starter', 'starter', 19, 190, 100, 3, '["100 credits/month", "All content tools", "Viral score engine", "Template marketplace", "Email support"]', 1),
('Pro', 'pro', 49, 490, 500, 10, '["500 credits/month", "Everything in Starter", "Trend hunter", "Competitor analysis", "Content calendar", "Auto repurposing", "Priority support"]', 2),
('Agency', 'agency', 149, 1490, 2000, 25, '["2000 credits/month", "Everything in Pro", "Team workspace (25 members)", "Custom templates", "API access", "Dedicated account manager", "White-label reports"]', 3);
```

### Seed Template Categories

```sql
INSERT INTO template_categories (name, slug, icon, sort_order) VALUES
('TikTok', 'tiktok', 'video', 0),
('Instagram', 'instagram', 'instagram', 1),
('YouTube', 'youtube', 'youtube', 2),
('LinkedIn', 'linkedin', 'linkedin', 3),
('Facebook', 'facebook', 'facebook', 4),
('Podcast', 'podcast', 'podcast', 5);
```

## Stripe Setup

1. Create products and prices in Stripe Dashboard
2. Copy price IDs to `subscription_plans` table
3. Set up webhook endpoint: `POST /api/billing/webhook/stripe`
4. Subscribe to events: `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`

## PayPal Setup

1. Create subscription plans in PayPal Developer Dashboard
2. Copy plan IDs to `subscription_plans` table
3. Set up webhook: `POST /api/billing/webhook/paypal`
4. Subscribe to events: `BILLING.SUBSCRIPTION.ACTIVATED`, `BILLING.SUBSCRIPTION.CANCELLED`, `PAYMENT.SALE.COMPLETED`

## Monitoring

- **Logs**: Pino JSON logging (pipe to your log aggregator)
- **Audit**: All mutations logged in `audit_logs` table
- **Rate Limits**: Monitor 429 responses for abuse
- **Credits**: Monitor `credit_transactions` for usage patterns
