# ViralContent AI Studio — Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                              │
│  React 19 + Vite 7 + Tailwind v4 + shadcn/Radix            │
│  Clerk Auth (React SDK) + TanStack Query                     │
│  Wouter Routing                                              │
└─────────────────┬───────────────────────────────────────────┘
                  │ HTTPS (REST JSON)
┌─────────────────▼───────────────────────────────────────────┐
│                     API Server                               │
│  Express 5 + TypeScript 5.9 + Pino Logger                   │
│  Clerk Middleware + Rate Limiter + Audit Logger              │
│                                                              │
│  ┌──────────┐ ┌───────────┐ ┌──────────┐ ┌───────────────┐ │
│  │ Billing  │ │ Credits   │ │Workspaces│ │  Templates    │ │
│  └──────────┘ └───────────┘ └──────────┘ └───────────────┘ │
│  ┌──────────┐ ┌───────────┐ ┌──────────┐ ┌───────────────┐ │
│  │ViralScore│ │ Trends    │ │Competitor│ │  Calendar     │ │
│  └──────────┘ └───────────┘ └──────────┘ └───────────────┘ │
│  ┌──────────┐ ┌───────────┐ ┌──────────┐                   │
│  │Repurpose │ │Notificatio│ │  Users   │                   │
│  └──────────┘ └───────────┘ └──────────┘                   │
└─────────────────┬───────────────┬───────────────────────────┘
                  │               │
    ┌─────────────▼───┐   ┌──────▼──────┐
    │   PostgreSQL    │   │  OpenAI API │
    │   (Drizzle ORM) │   │ gpt-4o-mini │
    └─────────────────┘   └─────────────┘
```

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Runtime | Node.js | 18+ |
| Language | TypeScript | 5.9 |
| Frontend | React | 19.1.0 |
| Build | Vite | 7.3 |
| CSS | Tailwind CSS | v4 |
| UI Components | shadcn/ui + Radix | ~40 components |
| Routing | Wouter | 3.3.5 |
| State/Cache | TanStack Query | 5.90 |
| Auth | Clerk | React 6.7, Express 2.1 |
| Backend | Express | 5.2.1 |
| ORM | Drizzle | 0.45.2 |
| Database | PostgreSQL | 15+ |
| AI | OpenAI | gpt-4o-mini |
| Monorepo | pnpm workspaces | |
| API Spec | OpenAPI 3.1 | + Orval codegen |

## Monorepo Structure

```
viralcontent/
├── artifacts/
│   ├── api-server/          # Express 5 backend
│   │   └── src/
│   │       ├── routes/      # All API route handlers
│   │       ├── middlewares/  # Auth, rate limit, audit
│   │       └── lib/         # OpenAI, logger, etc.
│   └── viralcontent/        # React frontend
│       └── src/
│           ├── pages/       # Page components
│           ├── components/  # Reusable UI components
│           └── hooks/       # Custom React hooks
├── lib/
│   ├── db/                  # Drizzle ORM + schemas
│   │   └── src/schema/      # All table definitions
│   ├── api-spec/            # OpenAPI 3.1 specification
│   ├── api-zod/             # Generated Zod validators
│   └── api-client-react/    # Generated React Query hooks
└── docs/                    # Documentation
```

## Data Flow

1. **Authentication**: Clerk handles signup/signin → JWT token → backend middleware validates
2. **User Sync**: On first login, `/users/sync` creates internal user record + signup bonus credits
3. **Credit System**: Every AI operation checks credits → deducts → logs transaction
4. **AI Operations**: Content generation, viral scoring, trend research, competitor analysis, repurposing → all go through OpenAI gpt-4o-mini
5. **Billing**: Stripe/PayPal webhooks → subscription status updates → credit refills

## Security

- **Authentication**: Clerk JWT validation on every protected route
- **Authorization**: RBAC via workspace roles (owner, admin, editor, viewer)
- **Rate Limiting**: Per-IP rate limiting (60 req/min API, 10 req/min AI)
- **Input Validation**: Zod schemas on all endpoints
- **Webhook Verification**: Signature verification for Stripe/PayPal webhooks
- **Audit Logging**: All mutating operations logged with user, IP, action
