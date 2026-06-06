# API Documentation

Base URL: `/api`

## Authentication
All protected endpoints require Clerk JWT in `Authorization: Bearer <token>` header.

---

## Health
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/healthz` | No | Health check |

## Users
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/users/sync` | Yes | Sync Clerk user to DB (creates on first login) |
| GET | `/users/me` | Yes | Get current user profile |
| PATCH | `/users/me` | Yes | Update user profile |

## Content Generation
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/generate` | Yes | Generate viral content (1 credit) |
| POST | `/analyze` | Yes | Analyze content performance (2 credits) |
| GET | `/history` | Yes | List generation history |
| GET | `/history/:id` | Yes | Get single generation |
| POST | `/history/:id/duplicate` | Yes | Duplicate a generation |
| GET | `/stats` | Yes | Get dashboard statistics |

## Billing
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/billing/plans` | No | List all subscription plans |
| GET | `/billing/subscription` | Yes | Get current subscription |
| POST | `/billing/subscribe` | Yes | Subscribe to a plan |
| POST | `/billing/cancel` | Yes | Cancel subscription |
| POST | `/billing/upgrade` | Yes | Upgrade/downgrade plan |
| GET | `/billing/invoices` | Yes | Get invoice history |
| POST | `/billing/webhook/stripe` | No | Stripe webhook handler |
| POST | `/billing/webhook/paypal` | No | PayPal webhook handler |

### Subscribe Request Body
```json
{
  "planSlug": "pro",
  "billingCycle": "monthly",
  "provider": "stripe"
}
```

## Credits
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/credits` | Yes | Get credit balance and costs |
| GET | `/credits/transactions` | Yes | Get transaction history |

### Credits Response
```json
{
  "balance": 500,
  "lifetimeUsed": 150,
  "lastRefillAt": "2024-01-01T00:00:00Z",
  "costs": {
    "GENERATE_CONTENT": 1,
    "ANALYZE_CONTENT": 2,
    "TREND_RESEARCH": 5,
    "COMPETITOR_ANALYSIS": 10
  }
}
```

## Workspaces
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/workspaces` | Yes | List user's workspaces |
| POST | `/workspaces` | Yes | Create workspace |
| GET | `/workspaces/:id/members` | Yes | List workspace members |
| POST | `/workspaces/:id/invite` | Yes | Invite member by email (owner/admin) |
| POST | `/workspaces/accept-invite` | Yes | Accept workspace invite |
| PATCH | `/workspaces/:id/members/:memberId` | Yes | Update member role (owner) |
| DELETE | `/workspaces/:id/members/:memberId` | Yes | Remove member |

### Workspace Roles
- `owner` — Full control, can delete workspace
- `admin` — Can invite/remove members, manage settings
- `editor` — Can create and edit content
- `viewer` — Read-only access

## Templates
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/templates/categories` | No | List template categories |
| POST | `/templates/categories` | Yes | Create category |
| GET | `/templates` | No | List templates (filter: categoryId, platform) |
| GET | `/templates/:id` | No | Get single template |
| POST | `/templates` | Yes | Create template |
| PATCH | `/templates/:id` | Yes | Update template |
| DELETE | `/templates/:id` | Yes | Delete template |
| POST | `/templates/:id/use` | No | Increment usage count |

### Template Platforms
`tiktok`, `instagram`, `youtube`, `linkedin`, `facebook`, `podcast`

## Viral Score
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/viral-score/:generationId` | No | Compute viral score |
| GET | `/viral-score/:generationId` | No | Get existing score |

### Viral Score Weights
| Component | Weight |
|-----------|--------|
| Hook Strength | 30% |
| Retention Probability | 35% |
| Shareability | 25% |
| Trend Alignment | 10% |

## Trends
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/trends/research` | Yes | Perform trend research (5 credits) |
| GET | `/trends` | Yes | List past research |
| GET | `/trends/:id` | No | Get research detail |

### Research Request Body
```json
{
  "source": "youtube",
  "category": "fitness",
  "region": "US"
}
```

## Competitor Analysis
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/competitor/analyze` | Yes | Submit analysis (10 credits) |
| GET | `/competitor/analyses` | Yes | List past analyses |
| GET | `/competitor/analyses/:id` | Yes | Get full report |

### Analyze Request Body
```json
{
  "platform": "youtube",
  "profileUrl": "https://youtube.com/@creator"
}
```

## Content Calendar
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/calendar` | Yes | Get entries (filter: start, end) |
| POST | `/calendar` | Yes | Create entry |
| PATCH | `/calendar/:id` | Yes | Update entry (drag-and-drop) |
| DELETE | `/calendar/:id` | Yes | Delete entry |
| POST | `/calendar/generate` | Yes | AI-generate calendar |

### Generate Calendar Request
```json
{
  "days": 30,
  "platform": "tiktok",
  "niche": "fitness"
}
```

## Auto Repurposing
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/repurpose/:generationId` | Yes | Repurpose for all platforms |
| GET | `/repurpose/:generationId` | Yes | Get repurposed versions |

Target platforms: `instagram_reel`, `youtube_short`, `linkedin_post`, `facebook_post`, `x_thread`

## Notifications
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/notifications` | Yes | Get notifications (limit param) |
| PATCH | `/notifications/:id/read` | Yes | Mark as read |
| POST | `/notifications/read-all` | Yes | Mark all as read |

## Rate Limits
| Scope | Limit |
|-------|-------|
| API (general) | 60 req/min per IP |
| Auth endpoints | 10 req/15min per IP |
| AI endpoints | 10 req/min per IP |

Response headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`
