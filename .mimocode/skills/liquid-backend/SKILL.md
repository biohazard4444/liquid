---
name: liquid-backend
description: Use when working on the Liquid backend — Fastify server, Prisma ORM, database schema, API routes, modules, Telegram bots, authentication, or testing. Trigger on mentions of 'Fastify', 'Prisma', 'backend', 'API', 'migration', 'schema', 'database', 'SQLite', 'PostgreSQL', 'JWT', 'Telegram bot', or files under `backend/`.
---

# Liquid Backend — Skill

## Stack

- **Framework:** Fastify 5
- **ORM:** Prisma 6
- **Database (dev):** SQLite (`file:./dev.db`)
- **Database (prod):** PostgreSQL
- **Auth:** JWT (`@fastify/jwt`) + bcryptjs
- **Validation:** Zod
- **API Docs:** Swagger + Swagger UI
- **Testing:** Vitest
- **Dev Server:** tsx (watch mode)
- **Module System:** ESM (`"type": "module"`)

## Project Structure

```
backend/
├── prisma/
│   └── schema.prisma       # Database schema (7 models)
├── src/
│   ├── server.ts            # Entry point
│   ├── app.ts               # Fastify app setup
│   ├── config/              # Environment config
│   ├── constants/           # Shared constants (addons, prices)
│   ├── lib/
│   │   ├── serializers.ts   # SHARED serializers (Decimal, Service, Order)
│   │   ├── audit.ts         # Logging
│   │   └── prisma.ts        # PrismaClient singleton
│   ├── modules/
│   │   ├── auth/            # Authentication (login, JWT)
│   │   ├── orders/          # Public orders API
│   │   ├── services/        # Public services API
│   │   └── admin/
│   │       ├── orders/      # Admin orders management
│   │       ├── services/    # Admin services management
│   │       ├── cold-calls/  # Cold calls management
│   │       └── analytics/   # Analytics/statistics
│   ├── plugins/             # Fastify plugins (JWT, CORS, etc.)
│   ├── routes/
│   │   └── index.ts         # Route registration
│   ├── services/
│   │   ├── telegram-bot.ts          # Admin Telegram bot
│   │   └── telegram-client-bot.ts   # Client Telegram bot
│   └── test/                # Tests
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── Dockerfile
├── .env
└── .env.example
```

## Database Schema (Prisma)

### Enums

```prisma
enum UserRole { ADMIN MANAGER }
enum OrderStatus { NEW CONFIRMED IN_PROGRESS COMPLETED CANCELLED }
enum CallbackPreference { ASAP MORNING AFTERNOON EVENING CUSTOM }
enum CallStatus { NOT_CONTACTED NOT_REACHED CONFIRMED CANCELLED_CLIENT IN_PROGRESS }
enum ColdLeadStatus { NOT_CONTACTED IN_PROGRESS DECLINED SUCCESSFUL CALL_BACK }
```

### Models

| Model | Description |
|-------|-------------|
| `User` | Admin/Manager accounts with roles, password hash, last login |
| `Service` | Cleaning services with slug, base price, pricing rules, tiers |
| `ServicePricingTier` | Price tiers per service (label, price, unit, min/max) |
| `Order` | Full order model with customer info, service, scheduling, status, addons (JSON) |
| `ColdCall` | Cold lead tracking with status, follow-up scheduling |
| `ColdCallNote` | Notes on cold calls |
| `RefreshToken` | JWT session management with revocation |

### Key Relations

- `Service` → `ServicePricingTier` (one-to-many, cascade delete)
- `Service` → `Order` (one-to-many, set null on delete)
- `User` → `Order` (one-to-many, "OrderAssignee")
- `User` → `ColdCall` (one-to-many, "ColdCallAssignee")
- `ColdCall` → `ColdCallNote` (one-to-many, cascade delete)

## API Routes

Registered in `backend/src/routes/index.ts`:

```
/health              → healthRoutes
/services            → publicServicesRoutes
/orders              → publicOrdersRoutes
/auth                → authRoutes
/admin/orders        → adminOrdersRoutes
/admin/services      → adminServicesRoutes
/admin/cold-calls    → adminColdCallRoutes
/admin/analytics     → adminAnalyticsRoutes
```

## Environment Variables

```env
NODE_ENV=development
HOST=0.0.0.0
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET=development-secret-key-at-least-32-chars
CORS_ORIGIN=http://localhost:3000
TELEGRAM_BOT_TOKEN=           # optional
TELEGRAM_CLIENT_BOT_TOKEN=    # optional
TELEGRAM_CHANNEL_ID=          # optional
TELEGRAM_PROXY=               # optional
ADMIN_INITIAL_EMAIL=admin@liquid.local
ADMIN_INITIAL_PASSWORD=ChangeMe123!
ADMIN_INITIAL_NAME=Liquid Admin
```

## How to Run

```bash
cd backend
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

## Testing

```bash
cd backend
npm test           # run once
npm run test:watch # watch mode
```

Config: `vitest.config.ts` — node environment, globals enabled, 15s timeout.

## Telegram Bots

### Admin Bot (`telegram-bot.ts`)
- Order management: view, change status
- Cold calls: view, change status
- Statistics: orders, revenue, conversion
- Excel export
- New order notifications with inline buttons
- Token: `TELEGRAM_BOT_TOKEN`

### Client Bot (`telegram-client-bot.ts`)
- Step-by-step order via Telegram
- Select service → area → name → phone → address → time → confirm
- Token: `TELEGRAM_CLIENT_BOT_TOKEN`

Both bots auto-start on server start. If token not set — bot is skipped (non-fatal).

## Important Notes

- SQLite in dev, PostgreSQL in prod
- Auth: JWT with role-based access (ADMIN, MANAGER). Manager cannot manage services
- Orders created via public API (no auth), managed via admin API (auth required)
- Telegram notifications are fire-and-forget on order creation
- Backend uses ESM modules, tsx for dev, compiles to `dist/` for prod
