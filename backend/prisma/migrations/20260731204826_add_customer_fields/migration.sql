-- CreateTable
CREATE TABLE "workers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "user_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "workers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "order_workers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order_id" TEXT NOT NULL,
    "worker_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_workers_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "order_workers_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "workers" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actor_id" TEXT,
    "actor_name" TEXT,
    "changes" JSONB,
    "meta" JSONB,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "display_id" TEXT NOT NULL,
    "service_id" TEXT,
    "service_slug" TEXT NOT NULL,
    "service_title" TEXT NOT NULL,
    "property_type" TEXT,
    "area_value" INTEGER,
    "area_unit" TEXT NOT NULL DEFAULT 'm²',
    "rooms" INTEGER,
    "bathrooms" INTEGER,
    "scheduled_start" DATETIME NOT NULL,
    "scheduled_end" DATETIME,
    "cleaning_started_at" DATETIME,
    "cleaning_finished_at" DATETIME,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "customer_email" TEXT,
    "telegram_username" TEXT,
    "telegram_user_id" TEXT,
    "telegram_profile_url" TEXT,
    "consent_marketing" BOOLEAN NOT NULL DEFAULT false,
    "address_line_1" TEXT,
    "address_line_2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postal_code" TEXT,
    "callback_preference" TEXT NOT NULL DEFAULT 'ASAP',
    "callback_start" DATETIME,
    "callback_end" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "cancel_reason" TEXT,
    "call_status" TEXT NOT NULL DEFAULT 'NOT_CONTACTED',
    "call_process_status" TEXT NOT NULL DEFAULT 'NEW',
    "next_follow_up_at" DATETIME,
    "quoted_price" DECIMAL,
    "currency" TEXT NOT NULL DEFAULT 'RUB',
    "manager_notes" TEXT,
    "source" TEXT NOT NULL DEFAULT 'website',
    "source_detail" TEXT,
    "utm_source" TEXT,
    "utm_campaign" TEXT,
    "utm_medium" TEXT,
    "addons" JSONB DEFAULT [],
    "comment" TEXT,
    "review_rating" INTEGER,
    "review_comment" TEXT,
    "assigned_to_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "orders_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "orders_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_orders" ("addons", "address_line_1", "address_line_2", "area_unit", "area_value", "assigned_to_id", "bathrooms", "call_status", "callback_end", "callback_preference", "callback_start", "city", "comment", "created_at", "currency", "customer_email", "customer_name", "customer_phone", "display_id", "id", "manager_notes", "postal_code", "property_type", "quoted_price", "rooms", "scheduled_end", "scheduled_start", "service_id", "service_slug", "service_title", "source", "state", "status", "telegram_profile_url", "telegram_user_id", "telegram_username", "timezone", "updated_at", "utm_campaign", "utm_medium", "utm_source") SELECT "addons", "address_line_1", "address_line_2", "area_unit", "area_value", "assigned_to_id", "bathrooms", "call_status", "callback_end", "callback_preference", "callback_start", "city", "comment", "created_at", "currency", "customer_email", "customer_name", "customer_phone", "display_id", "id", "manager_notes", "postal_code", "property_type", "quoted_price", "rooms", "scheduled_end", "scheduled_start", "service_id", "service_slug", "service_title", "source", "state", "status", "telegram_profile_url", "telegram_user_id", "telegram_username", "timezone", "updated_at", "utm_campaign", "utm_medium", "utm_source" FROM "orders";
DROP TABLE "orders";
ALTER TABLE "new_orders" RENAME TO "orders";
CREATE UNIQUE INDEX "orders_display_id_key" ON "orders"("display_id");
CREATE INDEX "orders_status_scheduled_start_idx" ON "orders"("status", "scheduled_start");
CREATE INDEX "orders_call_status_idx" ON "orders"("call_status");
CREATE INDEX "orders_call_process_status_idx" ON "orders"("call_process_status");
CREATE INDEX "orders_scheduled_start_idx" ON "orders"("scheduled_start");
CREATE INDEX "orders_created_at_idx" ON "orders"("created_at");
CREATE INDEX "orders_customer_phone_idx" ON "orders"("customer_phone");
CREATE INDEX "orders_telegram_username_idx" ON "orders"("telegram_username");
CREATE INDEX "orders_source_idx" ON "orders"("source");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "workers_email_key" ON "workers"("email");

-- CreateIndex
CREATE UNIQUE INDEX "workers_user_id_key" ON "workers"("user_id");

-- CreateIndex
CREATE INDEX "order_workers_order_id_idx" ON "order_workers"("order_id");

-- CreateIndex
CREATE INDEX "order_workers_worker_id_idx" ON "order_workers"("worker_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_workers_order_id_worker_id_key" ON "order_workers"("order_id", "worker_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_created_at_idx" ON "audit_logs"("entity_type", "created_at");
