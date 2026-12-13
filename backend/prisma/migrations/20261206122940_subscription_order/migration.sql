/*
  Warnings:

  - You are about to drop the `plan_token` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "SubscriptionOrderStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED', 'NEEDS_REVIEW');

-- DropForeignKey
ALTER TABLE "plan_token" DROP CONSTRAINT "plan_token_used_by_id_fkey";

-- DropTable
DROP TABLE "plan_token";

-- CreateTable
CREATE TABLE "subscription_order" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "plan_code" TEXT NOT NULL,
    "days" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "SubscriptionOrderStatus" NOT NULL DEFAULT 'PENDING',
    "snap_token" TEXT,
    "redirect_url" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "payment_type" TEXT,
    "midtrans_transaction_id" TEXT,
    "paid_at" TIMESTAMP(3),
    "applied_ends_at" TIMESTAMP(3),
    "last_synced_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_order_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "subscription_order_user_id_status_idx" ON "subscription_order"("user_id", "status");

-- CreateIndex
CREATE INDEX "subscription_order_user_id_created_at_idx" ON "subscription_order"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "subscription_order_status_created_at_idx" ON "subscription_order"("status", "created_at");

-- AddForeignKey
ALTER TABLE "subscription_order" ADD CONSTRAINT "subscription_order_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
