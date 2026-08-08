-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MANAGER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "services" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT,
    "base_price" DECIMAL NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "duration_minutes" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "pricing_rules" JSONB,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "service_pricing_tiers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "service_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL NOT NULL,
    "unit" TEXT NOT NULL,
    "min_value" INTEGER,
    "max_value" INTEGER,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "service_pricing_tiers_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "service_id" TEXT,
    "service_slug" TEXT NOT NULL,
    "service_title" TEXT NOT NULL,
    "property_type" TEXT,
    "area_value" INTEGER,
    "area_unit" TEXT NOT NULL DEFAULT 'sqft',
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
    "quoted_price" DECIMAL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "manager_notes" TEXT,
    "source" TEXT NOT NULL DEFAULT 'website',
    "assigned_to_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "orders_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "orders_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "cold_calls" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "source" TEXT,
    "source_ref" TEXT,
    "company_name" TEXT,
    "contact_name" TEXT,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "telegram_username" TEXT,
    "telegram_profile_url" TEXT,
    "potential_service_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NOT_CONTACTED',
    "preferred_callback_at" DATETIME,
    "last_contacted_at" DATETIME,
    "next_follow_up_at" DATETIME,
    "assigned_to_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "cold_calls_potential_service_id_fkey" FOREIGN KEY ("potential_service_id") REFERENCES "services" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "cold_calls_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "cold_call_notes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cold_call_id" TEXT NOT NULL,
    "manager_id" TEXT,
    "body" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "cold_call_notes_cold_call_id_fkey" FOREIGN KEY ("cold_call_id") REFERENCES "cold_calls" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "cold_call_notes_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "token_hash" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires_at" DATETIME NOT NULL,
    "revoked_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "services_slug_key" ON "services"("slug");

-- CreateIndex
CREATE INDEX "services_is_active_sort_order_idx" ON "services"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "service_pricing_tiers_service_id_sort_order_idx" ON "service_pricing_tiers"("service_id", "sort_order");

-- CreateIndex
CREATE INDEX "orders_status_scheduled_start_idx" ON "orders"("status", "scheduled_start");

-- CreateIndex
CREATE INDEX "orders_scheduled_start_idx" ON "orders"("scheduled_start");

-- CreateIndex
CREATE INDEX "orders_created_at_idx" ON "orders"("created_at");

-- CreateIndex
CREATE INDEX "orders_customer_phone_idx" ON "orders"("customer_phone");

-- CreateIndex
CREATE INDEX "orders_telegram_username_idx" ON "orders"("telegram_username");

-- CreateIndex
CREATE INDEX "cold_calls_status_next_follow_up_at_idx" ON "cold_calls"("status", "next_follow_up_at");

-- CreateIndex
CREATE INDEX "cold_calls_assigned_to_id_status_idx" ON "cold_calls"("assigned_to_id", "status");

-- CreateIndex
CREATE INDEX "cold_calls_phone_idx" ON "cold_calls"("phone");

-- CreateIndex
CREATE INDEX "cold_calls_created_at_idx" ON "cold_calls"("created_at");

-- CreateIndex
CREATE INDEX "cold_call_notes_cold_call_id_created_at_idx" ON "cold_call_notes"("cold_call_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_revoked_at_idx" ON "refresh_tokens"("user_id", "revoked_at");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");
