# Liquid Backend

Fastify + SQLite (dev) / PostgreSQL (prod) + Prisma API for the Liquid cleaning service website and admin panel.

## Local Setup

1. Copy `.env.example` to `.env`.
2. Install packages:

```bash
npm install
```

4. Generate the Prisma client and apply the migration:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

5. Start the API:

```bash
npm run dev
```

Health checks:

- `GET /api/v1/health`
- `GET /api/v1/health/ready`

Public order submission:

- `POST /api/v1/orders`

Example body:

```json
{
  "serviceSlug": "standard-cleaning",
  "scheduledStart": "2026-07-01T10:00:00.000Z",
  "timezone": "America/New_York",
  "customerName": "Jane Client",
  "customerPhone": "+1 555 0100",
  "customerEmail": "jane@example.com",
  "telegramUsername": "jane_client",
  "callbackPreference": "MORNING",
  "addressLine1": "123 Main St",
  "city": "New York",
  "state": "NY",
  "postalCode": "10001"
}
```

## Initial Scope

This slice initializes the API runtime, database schema, migration, seed data, public order creation, authentication, and admin CRUD routes.
