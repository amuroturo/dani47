# Changelog

## v1.0.0 — Initial SaaS Platform Release

### Features

#### Billing & Subscriptions (Phase 1)
- 4-tier pricing: Free / Starter ($19/mo) / Pro ($49/mo) / Agency ($149/mo)
- Monthly and annual billing cycles (annual = 10x monthly)
- Subscribe, cancel, upgrade/downgrade flows
- Invoice history
- Stripe and PayPal webhook handlers

#### Credit System (Phase 2)
- Per-user credit balance and transaction tracking
- Action costs: Generate (1), Analyze (2), Trend Research (5), Competitor Analysis (10)
- Automatic deduction on API calls
- Signup bonus credits based on plan

#### Team Workspaces (Phase 3)
- Workspace CRUD with member management
- Role-based access: Owner / Admin / Editor / Viewer
- Email-based invite system

#### Template Marketplace (Phase 4)
- 6 platform categories: TikTok, Instagram, YouTube, LinkedIn, Facebook, Podcast
- Template CRUD with search and platform filtering
- Usage tracking per template

#### Viral Score Engine (Phase 5)
- AI-powered content scoring (0-100)
- Weighted components: Hook Strength (30%), Retention Probability (35%), Shareability (25%), Trend Alignment (10%)
- Detailed analysis and recommendations per component

#### AI Trend Hunter (Phase 6)
- Multi-source trend research (YouTube, Google Trends, TikTok)
- Generates: trending topics, keywords with volume/growth, content ideas, hooks, hashtags

#### Competitor Analysis (Phase 7)
- URL submission for YouTube, Instagram, TikTok profiles
- AI-generated reports: top content, posting frequency, common hooks, content gaps, strategy

#### Content Calendar (Phase 8)
- 30/60/90-day AI-generated content plans
- Calendar CRUD with month grid navigation
- Drag-and-drop scheduling support

#### Auto Repurposing (Phase 9)
- One-click conversion to 5 platforms: Instagram Reel, YouTube Short, LinkedIn Post, Facebook Post, X Thread
- Platform-specific tone and format adaptation

#### UX Improvements (Phase 10)
- Dark mode (ThemeProvider)
- NotificationsCenter with unread badge and popover
- CreditsDisplay in top navigation
- Updated sidebar: Tools + Manage sections

### Backend Systems (Phases 12-13)
- Auth middleware (Clerk-based `requireAuth` + `getUserId`)
- Rate limiting: 60/min API, 10/min AI, 10/15min auth
- Audit logging: all mutations tracked with user, action, resource, IP
- 11 route modules mounted at `/api`

### Database (Phase 11)
- 21 new tables (24 total) with indexes, relations, and constraints
- Managed via Drizzle ORM (`drizzle-kit push`)

### Documentation (Phase 14)
- `docs/ARCHITECTURE.md` — System architecture overview
- `docs/DATABASE.md` — Full ERD and table descriptions
- `docs/API.md` — Complete endpoint reference
- `docs/DEPLOYMENT.md` — Environment setup and deployment guide

### Infrastructure
- `.env.example` with all required and optional variables documented
- Graceful OpenAI fallback (server boots without key; AI routes return 503)
- GitHub Actions CI pipeline (typecheck + build on push/PR)
- `.gitignore` for `.env` files

### Technical Notes
- Billing routes are safe without Stripe/PayPal SDK keys (pure DB operations)
- Frontend requires `VITE_CLERK_PUBLISHABLE_KEY` at build time
- Backend requires `DATABASE_URL` and `CLERK_*` keys at runtime
- `OPENAI_API_KEY` is optional — AI features gracefully degrade
