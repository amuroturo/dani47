# ViralContent AI Studio

A full-stack SaaS web app that generates viral TikTok / Instagram Reels / YouTube Shorts content — hook, script, scenes, caption, hashtags, and a viral score — from a plain-English idea.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Local Setup](#local-setup)
- [Database](#database)
- [Running the App](#running-the-app)
- [API Reference](#api-reference)
- [Deployment](#deployment)
- [Architecture Decisions](#architecture-decisions)

---

## Features

- **AI Content Generation** — GPT-4o-mini generates hooks, full scripts, shot lists (scenes), captions, and hashtags optimised for the chosen platform and style
- **Viral Score** — AI rates each piece of content 1–100 for virality
- **Content Analyzer** — paste an existing idea to get a better hook, better caption, editing tips, and trending improvements
- **History** — every generation is saved per-user; filter by platform or style, duplicate, delete
- **Studio Editor** — edit hook, script, and caption in-browser; save back to the database
- **Export** — copy to clipboard, download as TXT, or print/save as PDF
- **Dashboard** — stats: total generations, average viral score, platform & style breakdown, recent activity (Recharts)
- **Clerk Auth** — sign-up / sign-in with email; sessions secured via JWT
- **Dark / Light mode** — system-preference aware, toggle in Settings

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 7, TypeScript 5.9, Tailwind CSS 4, shadcn/ui, Framer Motion, Recharts, Wouter, TanStack Query |
| Auth | Clerk (`@clerk/react` v6, `@clerk/express` v2) |
| Backend | Express 5, Node.js 24, TypeScript 5.9, Pino logger |
| Database | PostgreSQL + Drizzle ORM + drizzle-zod |
| AI | OpenAI SDK (`openai` v6) — model `gpt-4o-mini` |
| API Contract | OpenAPI 3.1 spec → Orval codegen (React Query hooks + Zod schemas) |
| Build | esbuild (API server), Vite (frontend) |
| Package Manager | pnpm workspaces (monorepo) |

---

## Project Structure

```
.
├── artifacts/
│   ├── api-server/          # Express 5 REST API (served at /api)
│   │   ├── src/
│   │   │   ├── app.ts       # Express app, Clerk middleware, CORS
│   │   │   ├── index.ts     # Server entry point
│   │   │   ├── lib/
│   │   │   │   ├── logger.ts       # Pino singleton logger
│   │   │   │   └── openai.ts       # OpenAI client + system prompt
│   │   │   ├── middlewares/
│   │   │   │   └── clerkProxyMiddleware.ts  # Clerk JWKS proxy
│   │   │   └── routes/
│   │   │       ├── index.ts        # Router mount point
│   │   │       ├── health.ts       # GET /api/healthz
│   │   │       ├── generate.ts     # POST /api/generate, POST /api/analyze, GET /api/stats
│   │   │       └── history.ts      # CRUD /api/history
│   │   ├── build.mjs        # esbuild bundler script
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── viralcontent/        # React + Vite frontend (served at /)
│       ├── public/
│       │   ├── logo.svg
│       │   ├── favicon.svg
│       │   └── robots.txt
│       ├── src/
│       │   ├── App.tsx              # ClerkProvider, routes (Wouter), QueryClient
│       │   ├── main.tsx
│       │   ├── index.css            # Tailwind + CSS custom properties (dark theme)
│       │   ├── components/
│       │   │   ├── layout/Shell.tsx # Sidebar + mobile nav shell
│       │   │   ├── theme-provider.tsx
│       │   │   └── ui/              # shadcn/ui components (50+)
│       │   ├── hooks/
│       │   │   ├── use-toast.ts
│       │   │   └── use-mobile.tsx
│       │   ├── lib/utils.ts
│       │   └── pages/
│       │       ├── Landing.tsx      # Marketing home (unauthenticated)
│       │       ├── Dashboard.tsx    # Stats + recent activity
│       │       ├── Generate.tsx     # Main content generation form
│       │       ├── History.tsx      # List + filter saved generations
│       │       ├── HistoryDetail.tsx # Studio editor + export
│       │       ├── Analyze.tsx      # Content analyzer
│       │       ├── Settings.tsx     # Profile + theme toggle
│       │       └── not-found.tsx
│       ├── package.json
│       ├── vite.config.ts
│       └── tsconfig.json
│
├── lib/
│   ├── api-spec/            # OpenAPI 3.1 spec + Orval codegen config
│   │   ├── openapi.yaml     # Source of truth for all API contracts
│   │   └── orval.config.ts
│   ├── api-client-react/    # Generated React Query hooks (do not edit manually)
│   │   └── src/
│   │       ├── index.ts
│   │       └── generated/
│   │           ├── api.ts           # React Query hooks
│   │           └── api.schemas.ts   # Zod schemas
│   ├── api-zod/             # Generated Zod request/response schemas
│   │   └── src/
│   │       ├── index.ts
│   │       └── generated/
│   └── db/                  # Drizzle ORM schema + database client
│       ├── src/
│       │   ├── index.ts     # Exports: db client, schema
│       │   └── schema/
│       │       └── generations.ts  # generationsTable definition
│       └── drizzle.config.ts
│
├── pnpm-workspace.yaml      # Workspace packages, catalog pins, overrides
├── tsconfig.base.json       # Shared strict TypeScript defaults
├── tsconfig.json            # Solution config (composite libs only)
└── package.json             # Root scripts (typecheck, build)
```

---

## Prerequisites

| Tool | Minimum version | Install |
|---|---|---|
| Node.js | 20 LTS (24 recommended) | https://nodejs.org |
| pnpm | 9+ | `npm install -g pnpm` |
| PostgreSQL | 14+ | https://www.postgresql.org/download/ |

You also need accounts / keys for:

- **OpenAI** — API key from https://platform.openai.com/api-keys (requires a funded account)
- **Clerk** — app from https://dashboard.clerk.com (free tier is fine)

---

## Environment Variables

Create a `.env` file in the **repo root** (it is gitignored). Never commit real values.

```env
# ── Database ─────────────────────────────────────────────────────────────────
DATABASE_URL=postgresql://user:password@localhost:5432/viralcontent

# ── OpenAI ───────────────────────────────────────────────────────────────────
OPENAI_API_KEY=sk-...

# ── Clerk (backend) ──────────────────────────────────────────────────────────
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# ── Clerk (frontend — Vite exposes VITE_ prefixed vars to the browser) ───────
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_CLERK_PROXY_URL=https://<your-domain>/api/__clerk   # only needed in production
```

> **Note on Clerk proxy:** In development the Clerk JS SDK loads directly from Clerk's CDN.  
> In production the API server proxies Clerk JWKS/token requests through `/api/__clerk` so the frontend never needs to reach out to a third-party origin. `VITE_CLERK_PROXY_URL` must point to that path on your production domain.

---

## Local Setup

```bash
# 1. Clone the repo
git clone <repo-url>
cd viralcontent-ai-studio

# 2. Install all workspace dependencies
pnpm install

# 3. Copy the env template and fill in your values
cp .env.example .env
# edit .env with your DATABASE_URL, OPENAI_API_KEY, CLERK_* keys

# 4. Push the database schema
pnpm --filter @workspace/db run push

# 5. (Optional) Regenerate API client after changing openapi.yaml
pnpm --filter @workspace/api-spec run codegen
```

---

## Database

The app uses a single PostgreSQL table:

```sql
CREATE TABLE generations (
  id              SERIAL PRIMARY KEY,
  user_id         TEXT,                          -- Clerk user ID (nullable for anon)
  idea            TEXT        NOT NULL,
  platform        TEXT        NOT NULL,          -- tiktok | instagram | youtube
  style           TEXT        NOT NULL,          -- viral | educational | storytelling | motivational | promotional
  target_audience TEXT,
  hook            TEXT        NOT NULL,
  video_idea      TEXT        NOT NULL,
  script          TEXT        NOT NULL,
  scenes          TEXT        NOT NULL,          -- JSON array of Scene objects
  caption         TEXT        NOT NULL,
  hashtags        TEXT        NOT NULL,          -- JSON array of strings
  viral_score     INTEGER     NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Schema is managed with Drizzle ORM. To apply changes:

```bash
# Push schema changes to the database (dev only — no migration files)
pnpm --filter @workspace/db run push

# Force push (bypasses Drizzle safety prompts — use with caution)
pnpm --filter @workspace/db run push-force
```

---

## Running the App

The monorepo has two services that must both be running:

### Terminal 1 — API Server (port 8080, proxied at /api)

```bash
pnpm --filter @workspace/api-server run dev
```

The server builds with esbuild on every start, then listens on `PORT` (default `8080`).  
Health check: `curl http://localhost:8080/api/healthz`

### Terminal 2 — Frontend (Vite dev server)

```bash
pnpm --filter @workspace/viralcontent run dev
```

Vite listens on `PORT` (default `24825`) and proxies `/api/*` requests to the API server.  
Open http://localhost:24825 in your browser.

### Useful root-level commands

```bash
# Full typecheck across all packages (libs first, then leaf packages)
pnpm run typecheck

# Typecheck only the composite libs (faster, run after changing lib/ code)
pnpm run typecheck:libs

# Regenerate React Query hooks and Zod schemas from openapi.yaml
pnpm --filter @workspace/api-spec run codegen
```

---

## API Reference

All routes are mounted under `/api`. The full contract is in `lib/api-spec/openapi.yaml`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/healthz` | — | Health check |
| `POST` | `/api/generate` | optional | Generate viral content from an idea |
| `POST` | `/api/analyze` | — | Analyze existing content and suggest improvements |
| `GET` | `/api/stats` | Clerk JWT | Dashboard statistics for the current user |
| `GET` | `/api/history` | Clerk JWT | List saved generations (filter: `platform`, `style`, `limit`) |
| `GET` | `/api/history/:id` | Clerk JWT | Get one generation by ID |
| `PATCH` | `/api/history/:id` | Clerk JWT | Edit hook / script / caption |
| `DELETE` | `/api/history/:id` | Clerk JWT | Delete a generation |
| `POST` | `/api/history/:id/duplicate` | Clerk JWT | Duplicate a generation |

### Example — Generate content

```bash
curl -X POST http://localhost:8080/api/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <clerk-session-token>" \
  -d '{
    "idea": "5 morning habits that changed my life",
    "platform": "tiktok",
    "style": "viral",
    "targetAudience": "25-35 year old professionals"
  }'
```

---

## Deployment

The project is designed for Replit deployment but can be deployed anywhere that runs Node.js + PostgreSQL.

### Replit (original platform)

Both services are configured in their respective `.replit-artifact/artifact.toml` files:

- **API Server** — builds with esbuild, starts `node dist/index.mjs`, health-checked at `/api/healthz`
- **Frontend** — built with `vite build`, served as static files with SPA rewrite (`/* → /index.html`)

Set all environment variables in Replit Secrets before deploying.

### Self-hosted / other platforms

```bash
# Build the API server
pnpm --filter @workspace/api-server run build
# Binary: artifacts/api-server/dist/index.mjs
# Start: NODE_ENV=production PORT=8080 node artifacts/api-server/dist/index.mjs

# Build the frontend
pnpm --filter @workspace/viralcontent run build
# Output: artifacts/viralcontent/dist/public/
# Serve as static files with /* → /index.html fallback
# Proxy /api/* to the API server
```

Required environment variables in production (all listed in [Environment Variables](#environment-variables)):
`DATABASE_URL`, `OPENAI_API_KEY`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PROXY_URL`

---

## Architecture Decisions

- **Contract-first API** — `lib/api-spec/openapi.yaml` is the single source of truth. Running `codegen` regenerates all React Query hooks and Zod validation schemas. Never edit the generated files in `lib/api-client-react/` or `lib/api-zod/` directly.
- **Clerk proxy middleware** — The API server proxies Clerk's JWKS endpoint (`/api/__clerk`) so the app works behind a single domain in production without cross-origin issues.
- **Scenes and hashtags stored as JSON strings** — PostgreSQL `TEXT` columns hold JSON arrays (not `JSONB`) to keep the schema simple; the frontend parses them with `JSON.parse`.
- **`@clerk/react` v6 + `@clerk/express` v2** — both depend on `@clerk/shared` v4. Do not mix v5 of `@clerk/react` (which requires `@clerk/shared` v3) with `@clerk/express` v2 — they are incompatible in the same workspace.
- **No session-level auth enforcement on generate** — `/api/generate` saves to the DB with the Clerk `userId` when a token is present, but works anonymously too (for demo/testing). History and stats routes require a valid Clerk session.
