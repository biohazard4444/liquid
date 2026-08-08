/*
  Warnings:

  - You are about to drop the column `consent_marketing` on the `orders` table. All the data in the column will be lost.

*/
-- CreateTable
CREATE TABLE "promo_codes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "discount_type" TEXT NOT NULL DEFAULT 'fixed',
    "discount_value" DECIMAL NOT NULL DEFAULT 0,
    "commission_type" TEXT NOT NULL DEFAULT 'fixed',
    "commission_value" DECIMAL NOT NULL DEFAULT 0,
    "max_uses" INTEGER,
    "use_count" INTEGER NOT NULL DEFAULT 0,
    "expires_at" DATETIME,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "promo_codes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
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
    "promo_code_id" TEXT,
    "promo_discount" DECIMAL,
    "promo_commission" DECIMAL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "orders_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "orders_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "orders_promo_code_id_fkey" FOREIGN KEY ("promo_code_id") REFERENCES "promo_codes" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_orders" ("addons", "address_line_1", "address_line_2", "area_unit", "area_value", "assigned_to_id", "bathrooms", "call_process_status", "call_status", "callback_end", "callback_preference", "callback_start", "cancel_reason", "city", "cleaning_finished_at", "cleaning_started_at", "comment", "created_at", "currency", "customer_email", "customer_name", "customer_phone", "display_id", "id", "manager_notes", "next_follow_up_at", "postal_code", "property_type", "quoted_price", "review_comment", "review_rating", "rooms", "scheduled_end", "scheduled_start", "service_id", "service_slug", "service_title", "source", "source_detail", "state", "status", "telegram_profile_url", "telegram_user_id", "telegram_username", "timezone", "updated_at", "utm_campaign", "utm_medium", "utm_source") SELECT "addons", "address_line_1", "address_line_2", "area_unit", "area_value", "assigned_to_id", "bathrooms", "call_process_status", "call_status", "callback_end", "callback_preference", "callback_start", "cancel_reason", "city", "cleaning_finished_at", "cleaning_started_at", "comment", "created_at", "currency", "customer_email", "customer_name", "customer_phone", "display_id", "id", "manager_notes", "next_follow_up_at", "postal_code", "property_type", "quoted_price", "review_comment", "review_rating", "rooms", "scheduled_end", "scheduled_start", "service_id", "service_slug", "service_title", "source", "source_detail", "state", "status", "telegram_profile_url", "telegram_user_id", "telegram_username", "timezone", "updated_at", "utm_campaign", "utm_medium", "utm_source" FROM "orders";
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
CREATE UNIQUE INDEX "promo_codes_code_key" ON "promo_codes"("code");

-- CreateIndex
CREATE INDEX "promo_codes_code_idx" ON "promo_codes"("code");

-- CreateIndex
CREATE INDEX "promo_codes_is_active_idx" ON "promo_codes"("is_active");
