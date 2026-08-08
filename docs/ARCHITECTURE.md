# Liquid Architecture

## Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS 3, Framer Motion, Lucide icons
- **Backend:** Node.js, Fastify 5, TypeScript, Prisma ORM, Zod, Swagger
- **Database:** SQLite (dev), PostgreSQL (prod)
- **Auth:** JWT access tokens, bcrypt password hashing, role-based access (ADMIN, MANAGER, WORKER)
- **Deploy:** Docker Compose

## Database Schema

Core tables:

- `users` — administrators, managers, and workers who log in to the back office
- `orders` — incoming booking/request submissions from the public website
- `services` — active cleaning services shown on the homepage and booking form
- `service_pricing_tiers` — dynamic pricing tiers for each service
- `cold_calls` — manually entered or imported cold leads
- `cold_call_notes` — append-only manager notes for cold lead call history
- `workers` — cleaning staff assigned to orders
- `refresh_tokens` — JWT refresh token storage
- `audit_logs` — change history for orders and other entities
- `promo_codes` — discount and promo code management

Important enums:

- `UserRole`: `ADMIN`, `MANAGER`, `WORKER`
- `OrderStatus`: `NEW`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`
- `CallProcessStatus`: `NEW`, `NO_ANSWER`, `CALLBACK`, `DECLINED`, `ACCEPTED`
- `OrderSource`: `WEBSITE`, `BOT`, `PHONE`

## REST API Structure

### Public

- `GET /api/v1/health`
- `GET /api/v1/health/ready`
- `GET /api/v1/services` — list all services
- `GET /api/v1/services/:slug` — service detail
- `POST /api/v1/orders` — create order (public, no auth)
- `POST /api/v1/promo-codes/validate` — validate promo code

### Auth

- `POST /api/v1/auth/login` — returns JWT access token

### Admin (JWT required, role: ADMIN or MANAGER)

- `GET /api/v1/admin/orders` — list orders with filters
- `GET /api/v1/admin/orders/:id` — order detail
- `PATCH /api/v1/admin/orders/:id` — update order
- `PATCH /api/v1/admin/orders/:id/status` — change order status
- `PATCH /api/v1/admin/orders/:id/full` — full order update
- `POST /api/v1/admin/orders/:id/process` — process order (confirm/decline/callback)
- `POST /api/v1/admin/orders/:id/assign` — assign workers
- `DELETE /api/v1/admin/orders/:id` — delete order
- `POST /api/v1/admin/orders` — create order from admin

- `GET /api/v1/admin/services` — list services
- `POST /api/v1/admin/services` — create service
- `PATCH /api/v1/admin/services/:id` — update service
- `DELETE /api/v1/admin/services/:id` — delete service

- `GET /api/v1/admin/workers` — list workers
- `POST /api/v1/admin/workers` — create worker
- `PATCH /api/v1/admin/workers/:id` — update worker
- `DELETE /api/v1/admin/workers/:id` — delete worker

- `GET /api/v1/admin/users` — list users
- `POST /api/v1/admin/users` — create user
- `PATCH /api/v1/admin/users/:id` — update user
- `DELETE /api/v1/admin/users/:id` — delete user

- `GET /api/v1/admin/cold-calls` — list cold calls
- `POST /api/v1/admin/cold-calls` — create cold call
- `POST /api/v1/admin/cold-calls/import` — import cold calls from CSV
- `GET /api/v1/admin/cold-calls/:id` — cold call detail
- `PATCH /api/v1/admin/cold-calls/:id` — update cold call
- `PATCH /api/v1/admin/cold-calls/:id/status` — change cold call status
- `POST /api/v1/admin/cold-calls/:id/notes` — add note to cold call

- `GET /api/v1/admin/promo-codes` — list promo codes
- `POST /api/v1/admin/promo-codes` — create promo code
- `PATCH /api/v1/admin/promo-codes/:id` — update promo code
- `DELETE /api/v1/admin/promo-codes/:id` — delete promo code

- `GET /api/v1/admin/analytics` — dashboard statistics
- `GET /api/v1/admin/audit` — audit log

### Worker (JWT required, role: WORKER)

- `GET /api/v1/worker/orders` — orders assigned to this worker
- `GET /api/v1/worker/stats` — worker statistics

### Slots

- `GET /api/v1/slots` — available time slots

## Frontend Pages

- `/` — Homepage (Hero, HowItWorks, Services, ContactCTA)
- `/checkout` — Calculator + order form
- `/services` — Service listing
- `/services/[slug]` — Service detail
- `/about` — About company
- `/contact` — Contact page
- `/privacy` — Privacy policy
- `/consent` — Data processing consent
- `/order/:id` — Order status tracking
- `/admin` — Admin panel SPA (orders, analytics, workers, audit)
- `/worker` — Worker panel (orders + stats)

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

## Deployment

```bash
docker-compose up -d
```
