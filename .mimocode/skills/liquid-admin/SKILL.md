---
name: liquid-admin
description: Use when working on the Liquid admin panel — orders management, cold calls, analytics dashboard, admin login, or any admin-related task. Trigger on mentions of 'админ', 'admin panel', 'admin panel', 'заказы', 'холодные звонки', 'статистика', 'дашборд', 'orders table', 'cold calls', or files under `frontend/src/app/admin/` and `frontend/src/components/admin/`.
---

# Liquid Admin Panel — Skill

## Access Rules

ALL files inside these directories are editable:
- `frontend/src/app/admin/` — admin pages
- `frontend/src/components/admin/` — admin components
- `frontend/src/lib/admin/` — admin API and types

## Admin Components

| File | BLOCK | Description |
|------|-------|-------------|
| `components/admin/AdminLogin.tsx` | 26 | Login form (email + password + JWT) |
| `components/admin/OrdersTable.tsx` | 27 | Orders table (active / archive) |
| `components/admin/CallsTable.tsx` | 28 | Calls (orders + cold leads) |
| `components/admin/OrdersLedger.tsx` | 29 | Full orders ledger (search, filter, Excel) |
| `components/admin/WorkingTable.tsx` | 30 | Working table (active only) |
| `components/admin/AnalyticsDashboard.tsx` | 34 | Embeddable analytics dashboard |
| `components/admin/ColdCallsTable.tsx` | 35 | Cold calls (not in main UI) |

## Admin Pages

| File | BLOCK | Description |
|------|-------|-------------|
| `app/admin/page.tsx` | 31 | Sidebar (navigation: Orders/Statistics/Tables) |
| `app/admin/analytics/page.tsx` | 32–33 | Stats cards + ECharts graphs |

## Admin API Endpoints (JWT required)

- `POST /api/v1/auth/login` → `{ accessToken }`
- `GET /api/v1/admin/orders` — list orders
- `PATCH /api/v1/admin/orders/:id/status` — change order status
- `GET /api/v1/admin/cold-calls` — list cold calls
- `GET /api/v1/admin/analytics` — statistics

## Auth Flow

1. User enters email + password in `AdminLogin.tsx`
2. `POST /api/v1/auth/login` with credentials
3. Receive `{ accessToken }` — stored in localStorage
4. All subsequent admin API calls include `Authorization: Bearer <token>`

## Roles

- **ADMIN** — full access (manage services, orders, cold calls, analytics)
- **MANAGER** — limited (cannot manage services)

## Key Files

| File | Purpose |
|------|---------|
| `frontend/src/lib/admin/auth.ts` | Auth functions (login, logout, token management) |
| `frontend/src/lib/admin/types/auth.ts` | Auth types |
| `frontend/src/lib/admin/types/cold-call.ts` | Cold call types |
| `backend/src/modules/admin/` | Backend admin modules |
| `backend/src/modules/auth/` | Auth module (login, JWT) |

## Analytics Dashboard

Uses ECharts (`echarts` + `echarts-for-react`). Stats cards show:
- Total orders
- Revenue
- Conversion rate
- Active orders

Charts show:
- Orders over time
- Revenue over time
- Service distribution

## Cold Calls

Cold call statuses:
- `NOT_CONTACTED` — new lead
- `IN_PROGRESS` — being worked
- `DECLINED` — not interested
- `SUCCESSFUL` — converted to order
- `CALL_BACK` — schedule follow-up

## Excel Export

`OrdersLedger.tsx` uses `xlsx` (SheetJS) for Excel export. The `xlsx` package is installed in both frontend and backend.
