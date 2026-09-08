---
name: liquid-project
description: Use when working on the Liquid cleaning service project — any task involving the Liquid codebase, frontend, backend, admin panel, API, database, Docker, or deployment. Trigger on mentions of 'Liquid', 'клининг', 'уборка', 'cleaning service', or any file under the project root. Also trigger when the user asks about project structure, BLOCK-ID mapping, or shared files.
---

# Liquid v0.9 — Project Context Skill

## What is Liquid

Liquid is a cleaning service (apartments, houses, offices) web application: public website + admin panel.

- **Repo:** https://github.com/biohazard4444/liquid
- **Version:** 0.9 (July 2026)
- **Status:** Basic functionality ready. Awaiting testing and YuKassa integration.

## Stack

- **Frontend:** Next.js 15, React 19, Tailwind CSS 3, Framer Motion, Lucide icons
- **Backend:** Fastify, Prisma ORM, SQLite (dev), JWT auth, Zod, Swagger
- **Deploy:** Direct process (no Docker)

## Server

| Параметр | Значение |
|----------|----------|
| IP | `158.255.4.134` |
| Пользователь | `root` |
| SSH-ключ | `C:\Users\david\.ssh\yc_key` |
| Подключение | `ssh -i C:\Users\david\.ssh\yc_key root@158.255.4.134` |
| Хостинг | HostKey |
| Домен | `liquid-clean.ru` |
| Проект на сервере | `/opt/liquid/` |

## Project Structure

```
liquid-v0.9/
├── frontend/          # Next.js 15 — public site + admin panel
│   └── src/
│       ├── app/       # Pages (App Router)
│       ├── components/
│       │   ├── sections/    # Client homepage sections
│       │   ├── admin/       # Admin components (tables, dashboard, login)
│       │   ├── layout/      # Header, Footer, ClientShell
│       │   ├── ui/          # Utilities (buttons, cards, animations)
│       │   └── analytics/   # Yandex.Metrika
│       ├── constants/  # Service data, calculator
│       └── lib/
│           ├── admin/       # ONLY admin (auth, cold-calls, types)
│           ├── api/         # SHARED (client, services)
│           ├── hooks/       # Client hooks
│           ├── types/       # SHARED types (order, service)
│           └── utils.ts     # SHARED functions (formatDate, statusConfig)
├── backend/           # Fastify + Prisma + SQLite
│   └── src/
│       ├── modules/   # auth, orders, services, admin/*
│       ├── routes/    # Route registration
│       ├── services/  # Telegram bots
│       └── lib/
│           ├── serializers.ts  # SHARED serializers
│           ├── audit.ts        # Logging
│           └── prisma.ts       # PrismaClient
├── plugins/           # Express microservices (Telegram, YuKassa, Analytics)
├── docs/              # Documentation
└── AGENTS.md          # Project context
```

## ACCESS RULES — CRITICAL

### Client site — DO NOT TOUCH without explicit permission

All files EXCEPT `app/admin/` and `components/admin/` are client site. Edit only with explicit user permission.

### Admin panel — CAN edit

All files inside:
- `frontend/src/app/admin/` — admin pages
- `frontend/src/components/admin/` — admin components
- `frontend/src/lib/admin/` — admin API and types

### SHARED files — change with caution

Files marked with `// SHARED:` at the top are used by both client site and admin. Only add, never change existing signatures:
- `constants/services.ts` — service data
- `constants/calculator-data.tsx` — calculator data
- `lib/api/client.ts` — API client
- `lib/api/services.ts` — service functions
- `lib/types/order.ts` — order types
- `lib/types/service.ts` — service types

## BLOCK-ID Mapping

Every UI block is marked with `// BLOCK-XX:` or `{/* BLOCK-XX: */}`.

### Client Site (BLOCK-01 — BLOCK-17)

| ID | File | Description |
|----|------|-------------|
| 01 | `components/sections/Hero.tsx` | Hero section |
| 02 | `components/sections/HowItWorks.tsx` | "How we work" (4 steps) |
| 04 | `components/sections/Services.tsx` | Services — cards with prices |
| 06 | `components/sections/ContactCTA.tsx` | CTA "Ready to order?" |
| 07–11 | `app/checkout/page.tsx` | Calculator, addons, total, form, support |
| 12–15 | `app/services/page.tsx` | Services page |
| 16 | `app/services/[slug]/page.tsx` | Service detail page |
| 17 | `app/contact/page.tsx` | Contact page |

### Admin Panel (BLOCK-26 — BLOCK-35)

| ID | File | Description |
|----|------|-------------|
| 26 | `components/admin/AdminLogin.tsx` | Login form |
| 27 | `components/admin/OrdersTable.tsx` | Orders table |
| 28 | `components/admin/CallsTable.tsx` | Calls table |
| 29 | `components/admin/OrdersLedger.tsx` | Full orders ledger |
| 30 | `components/admin/WorkingTable.tsx` | Working table (active only) |
| 31 | `app/admin/page.tsx` | Sidebar navigation |
| 32–33 | `app/admin/analytics/page.tsx` | Stats cards + ECharts |
| 34 | `components/admin/AnalyticsDashboard.tsx` | Embeddable analytics |
| 35 | `components/admin/ColdCallsTable.tsx` | Cold calls |

## API Endpoints

### Public
- `GET /api/v1/services` — list services
- `POST /api/v1/orders` — create order

### Admin (JWT required)
- `POST /api/v1/auth/login` → `{ accessToken }`
- `GET /api/v1/admin/orders` — list orders
- `PATCH /api/v1/admin/orders/:id/status` — change status
- `GET /api/v1/admin/cold-calls` — cold calls
- `GET /api/v1/admin/analytics` — statistics

## Prices

| Service | Price |
|---------|-------|
| Поддерживающая уборка | 149 ₽/м² |
| Генеральная уборка | 229 ₽/м² |
| Уборка после ремонта | 279 ₽/м² |
| Мойка СВЧ | 649 ₽ |
| Мойка холодильника | 849 ₽ |
| Стандартные окна | 1 399 ₽/шт |
| Балконный блок | 1 999 ₽ |
| Межплиточные швы | 449 ₽/м² |
| Мойка фасадов | 249 ₽/м² |

## Order Flow

```
Homepage (#calculator) → /checkout?service=...&area=...&price=... → /order/[id]
```

Data passed via URL params. Order created via `POST /api/v1/orders`. Fallback to localStorage if backend unavailable.

## Design System

- **Colors:** `accent: #6fb6ed`, `surface: #E5E7EB`, `ink: #111827`
- **Font:** Montserrat + Inter
- **Style:** Minimalist-premium, pill buttons, rounded-2xl cards
- **Animations:** Framer Motion (whileTap, AnimatePresence, scroll reveal)

## How to Run

```bash
# Backend
cd backend && npm install && npx prisma migrate dev && npx prisma db seed && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

## Collaboration Rules

1. `git pull` before starting work
2. `git commit` + `git push` after each change
3. Commits in Russian, format: `feat:`, `fix:`, `refactor:`, `docs:`
4. Check `git diff` before push
5. Don't edit client site without permission
6. After editing SHARED files — check both places (client + admin)
