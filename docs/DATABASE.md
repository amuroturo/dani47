# Database Schema

## Entity Relationship Diagram

```
┌──────────────┐     ┌──────────────────┐     ┌──────────────┐
│    users      │────▶│  subscriptions   │────▶│subscription_ │
│              │     │                  │     │    plans      │
│ id           │     │ id               │     │              │
│ clerk_id (U) │     │ user_id (FK)     │     │ id           │
│ email (U)    │     │ plan_id (FK)     │     │ name         │
│ name         │     │ status           │     │ slug (U)     │
│ avatar_url   │     │ billing_cycle    │     │ monthly_price│
│ onboarding   │     │ provider         │     │ annual_price │
└──────┬───────┘     │ stripe_sub_id    │     │ credits/mo   │
       │             │ paypal_sub_id    │     │ max_members  │
       │             └──────────────────┘     └──────────────┘
       │
       ├────────────▶┌──────────────────┐
       │             │    credits       │
       │             │                  │
       │             │ id               │
       │             │ user_id (FK, U)  │
       │             │ balance          │
       │             │ lifetime_used    │
       │             └──────────────────┘
       │
       ├────────────▶┌──────────────────┐     ┌──────────────┐
       │             │credit_transactions│     │  invoices    │
       │             │                  │     │              │
       │             │ id               │     │ id           │
       │             │ user_id (FK)     │     │ user_id (FK) │
       │             │ amount           │     │ sub_id (FK)  │
       │             │ type             │     │ amount       │
       │             │ action           │     │ status       │
       │             │ balance_after    │     └──────────────┘
       │             └──────────────────┘
       │
       ├────────────▶┌──────────────────┐     ┌──────────────┐
       │             │  workspaces      │────▶│workspace_    │
       │             │                  │     │  members     │
       │             │ id               │     │              │
       │             │ name             │     │ id           │
       │             │ slug (U)         │     │ workspace_id │
       │             │ owner_id (FK)    │     │ user_id (FK) │
       │             └──────────────────┘     │ role         │
       │                                      └──────────────┘
       │
       ├────────────▶┌──────────────────┐
       │             │  notifications   │
       │             │                  │
       │             │ id               │
       │             │ user_id (FK)     │
       │             │ type, title, msg │
       │             │ read             │
       │             └──────────────────┘
       │
       └────────────▶┌──────────────────┐
                     │   audit_logs     │
                     │                  │
                     │ id               │
                     │ user_id (FK)     │
                     │ action, resource │
                     │ ip_address       │
                     └──────────────────┘

┌──────────────┐     ┌──────────────────┐
│ generations  │────▶│  viral_scores    │
│              │     │                  │
│ id           │     │ id               │
│ user_id      │     │ generation_id(FK)│
│ workspace_id │     │ overall_score    │
│ idea, hook   │     │ hook_strength    │
│ script, etc  │     │ retention_prob   │
│ viral_score  │     │ shareability     │
└──────┬───────┘     │ trend_alignment  │
       │             └──────────────────┘
       │
       └────────────▶┌──────────────────┐
                     │repurposed_content│
                     │                  │
                     │ id               │
                     │ source_gen_id(FK)│
                     │ target_platform  │
                     │ hook, content    │
                     └──────────────────┘

┌──────────────┐     ┌──────────────────┐
│template_     │────▶│   templates      │
│ categories   │     │                  │
│              │     │ id               │
│ id           │     │ category_id (FK) │
│ name         │     │ name, platform   │
│ slug (U)     │     │ hook, structure  │
└──────────────┘     │ cta, hashtags    │
                     └──────────────────┘

┌──────────────┐     ┌──────────────────┐
│   trends     │────▶│ trend_keywords   │
│              │     │                  │
│ id           │     │ id               │
│ user_id (FK) │     │ trend_id (FK)    │
│ source       │     │ keyword          │
│ topics, etc  │     │ volume, growth   │
└──────────────┘     └──────────────────┘

┌──────────────────┐ ┌──────────────────┐
│competitor_       │▶│competitor_       │
│ analyses         │ │  reports         │
│                  │ │                  │
│ id               │ │ id               │
│ user_id (FK)     │ │ analysis_id (FK) │
│ platform         │ │ top_content      │
│ profile_url      │ │ posting_freq     │
│ status           │ │ common_hooks     │
└──────────────────┘ │ content_gaps     │
                     │ strategy         │
                     └──────────────────┘

┌──────────────────┐
│calendar_entries  │
│                  │
│ id               │
│ user_id (FK)     │
│ workspace_id(FK) │
│ title, platform  │
│ scheduled_date   │
│ hook, caption    │
│ cta, hashtags    │
│ status           │
└──────────────────┘
```

## Tables Summary

| Table | Description | Key Columns |
|-------|------------|-------------|
| `users` | Internal user records synced from Clerk | clerk_id, email |
| `subscription_plans` | Available billing plans | slug, monthly_price, credits_per_month |
| `subscriptions` | Active user subscriptions | user_id, plan_id, status, provider |
| `invoices` | Payment history | user_id, amount, status |
| `credits` | User credit balances | user_id, balance |
| `credit_transactions` | Credit usage log | user_id, amount, action |
| `workspaces` | Team workspaces | owner_id, name, slug |
| `workspace_members` | Workspace membership | workspace_id, user_id, role |
| `workspace_invites` | Pending invitations | workspace_id, email, token |
| `template_categories` | Template groupings | name, slug |
| `templates` | Content templates | category_id, platform, hook, structure |
| `generations` | AI-generated content | user_id, idea, platform, viral_score |
| `viral_scores` | Detailed score breakdowns | generation_id, hook_strength, etc. |
| `trends` | Trend research results | user_id, source, topics, keywords |
| `trend_keywords` | Individual trend keywords | trend_id, keyword, volume |
| `competitor_analyses` | Competitor analysis requests | user_id, platform, profile_url |
| `competitor_reports` | Analysis results | analysis_id, top_content, gaps |
| `calendar_entries` | Content calendar items | user_id, scheduled_date, platform |
| `repurposed_content` | Cross-platform adaptations | source_generation_id, target_platform |
| `notifications` | User notifications | user_id, type, title, read |
| `audit_logs` | Action audit trail | user_id, action, resource |
| `conversations` | AI chat conversations | user_id |
| `messages` | Chat messages | conversation_id, role, content |

## Credit Costs

| Action | Cost |
|--------|------|
| Generate Content | 1 credit |
| Analyze Content | 2 credits |
| Trend Research | 5 credits |
| Competitor Analysis | 10 credits |
