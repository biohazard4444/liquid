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
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "customer_email" TEXT,
    "telegram_username" TEXT,
    "telegram_user_id" TEXT,
    "telegram_profile_url" TEXT,
    "address_line_1" TEXT,
    "address_line_2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postal_code" TEXT,
    "callback_preference" TEXT NOT NULL DEFAULT 'ASAP',
    "callback_start" DATETIME,
    "callback_end" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "call_status" TEXT NOT NULL DEFAULT 'NOT_CONTACTED',
    "quoted_price" DECIMAL,
    "currency" TEXT NOT NULL DEFAULT 'RUB',
    "manager_notes" TEXT,
    "source" TEXT NOT NULL DEFAULT 'website',
    "utm_source" TEXT,
    "utm_campaign" TEXT,
    "utm_medium" TEXT,
    "addons" JSONB DEFAULT [],
    "comment" TEXT,
    "assigned_to_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "orders_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "orders_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_orders" ("addons", "address_line_1", "address_line_2", "area_unit", "area_value", "assigned_to_id", "bathrooms", "callback_end", "callback_preference", "callback_start", "city", "comment", "created_at", "currency", "customer_email", "customer_name", "customer_phone", "display_id", "id", "manager_notes", "postal_code", "property_type", "quoted_price", "rooms", "scheduled_end", "scheduled_start", "service_id", "service_slug", "service_title", "source", "state", "status", "telegram_profile_url", "telegram_user_id", "telegram_username", "timezone", "updated_at", "utm_campaign", "utm_medium", "utm_source") SELECT "addons", "address_line_1", "address_line_2", "area_unit", "area_value", "assigned_to_id", "bathrooms", "callback_end", "callback_preference", "callback_start", "city", "comment", "created_at", "currency", "customer_email", "customer_name", "customer_phone", "display_id", "id", "manager_notes", "postal_code", "property_type", "quoted_price", "rooms", "scheduled_end", "scheduled_start", "service_id", "service_slug", "service_title", "source", "state", "status", "telegram_profile_url", "telegram_user_id", "telegram_username", "timezone", "updated_at", "utm_campaign", "utm_medium", "utm_source" FROM "orders";
DROP TABLE "orders";
ALTER TABLE "new_orders" RENAME TO "orders";
CREATE UNIQUE INDEX "orders_display_id_key" ON "orders"("display_id");
CREATE INDEX "orders_status_scheduled_start_idx" ON "orders"("status", "scheduled_start");
CREATE INDEX "orders_call_status_idx" ON "orders"("call_status");
CREATE INDEX "orders_scheduled_start_idx" ON "orders"("scheduled_start");
CREATE INDEX "orders_created_at_idx" ON "orders"("created_at");
CREATE INDEX "orders_customer_phone_idx" ON "orders"("customer_phone");
CREATE INDEX "orders_telegram_username_idx" ON "orders"("telegram_username");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
