-- AlterTable
ALTER TABLE "orders" ADD COLUMN "team_budget" DECIMAL;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_order_workers" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "order_id" TEXT NOT NULL,
    "worker_id" TEXT NOT NULL,
    "pay_type" TEXT NOT NULL DEFAULT 'fixed',
    "pay_value" DECIMAL NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_workers_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "order_workers_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "workers" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_order_workers" ("created_at", "id", "order_id", "worker_id") SELECT "created_at", "id", "order_id", "worker_id" FROM "order_workers";
DROP TABLE "order_workers";
ALTER TABLE "new_order_workers" RENAME TO "order_workers";
CREATE INDEX "order_workers_order_id_idx" ON "order_workers"("order_id");
CREATE INDEX "order_workers_worker_id_idx" ON "order_workers"("worker_id");
CREATE UNIQUE INDEX "order_workers_order_id_worker_id_key" ON "order_workers"("order_id", "worker_id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
