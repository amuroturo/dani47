# ViralContent AI Studio — SaaS Platform Implementation Plan

## Codebase Audit Results

### Current Stack
| Layer | Tech |
|-------|------|
| Monorepo | pnpm workspace |
| Backend | Express 5 + TypeScript |
| Frontend | React 19 + Vite 7 + Wouter + TanStack Query |
| UI | Tailwind CSS v4 + shadcn/Radix components |
| Database | PostgreSQL + Drizzle ORM |
| Auth | Clerk (frontend + backend) |
| AI | OpenAI (gpt-4o-mini) |
| API Spec | OpenAPI 3.1 + Orval codegen |

### Existing Assets (Reusable)
- Full shadcn component library (~40 components)
- ThemeProvider (dark/light/system)
- Shell layout with responsive sidebar
- Express + Drizzle ORM pipeline
- Clerk auth on both ends
- OpenAPI → Orval codegen pipeline
- TanStack Query integration

### Existing DB Tables
- `generations` (id, userId, idea, platform, style, hook, script, scenes, caption, hashtags, viralScore, etc.)
- `conversations` / `messages` (exist but unused)

### Existing Routes
- `/api/generate`, `/api/analyze`, `/api/history`, `/api/stats`, `/api/healthz`

### Existing Pages
- Landing, Dashboard, Generate, Analyze, History, HistoryDetail, Settings, SignIn, SignUp

---

## Implementation Order

### Phase 11 (Database) — FIRST
All new tables, migrations, indexes, relations. Foundation for everything else.

### Phase 1 — Billing & Subscriptions
Tables: `subscription_plans`, `subscriptions`, `invoices`, `payment_methods`
Stripe + PayPal integration, webhooks, plan management UI.

### Phase 2 — Credit System
Tables: `credits`, `credit_transactions`
Middleware to enforce credits, dashboard widget.

### Phase 3 — Team Workspace
Tables: `workspaces`, `workspace_members`, `workspace_invites`
RBAC roles, invite flow.

### Phase 4 — Template Marketplace
Tables: `template_categories`, `templates`
CRUD APIs, template browser UI.

### Phase 5 — Viral Score Engine
Scoring algorithm (hook 30%, retention 35%, shareability 25%, trend 10%).
Score breakdown UI component.

### Phase 6 — AI Trend Hunter
Tables: `trends`, `trend_keywords`
YouTube/Google Trends integration, trend dashboard.

### Phase 7 — Competitor Analysis
Tables: `competitor_analyses`, `competitor_reports`
URL submission, AI-powered analysis.

### Phase 8 — Content Calendar
Tables: `calendar_entries`
30/60/90-day views, drag-and-drop scheduling.

### Phase 9 — Auto Repurposing
Tables: `repurposed_content`
Cross-platform content conversion engine.

### Phase 10 — UX Improvements
Dark mode toggle, notifications, onboarding wizard, analytics dashboard, empty states, loading skeletons, error boundaries, responsive design.

### Phase 12 — API
REST validation, error handling, rate limiting, audit logs.

### Phase 13 — Security
RBAC middleware, input validation, webhook verification, protected routes, usage limits.

### Phase 14 — Documentation
Architecture diagram, DB diagram, API docs, deployment guide.
