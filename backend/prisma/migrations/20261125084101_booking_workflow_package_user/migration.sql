/*
  Warnings:

  - Added the required column `client_source` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `deadline` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `editor_name` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `end_at` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `location` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `number_of_people` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `package_name` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `package_price` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `photographer_name` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `session_type` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `start_at` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_price` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `university_or_agency` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `user_id` to the `booking` table without a default value. This is not possible if the table is not empty.
  - Added the required column `whatsapp` to the `booking` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('INQUIRY', 'PENDING_DP', 'CONFIRMED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PaymentType" AS ENUM ('DP', 'INSTALLMENT', 'FULL');

-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('NONE', 'TRIAL', 'PRO');

-- AlterTable
ALTER TABLE "booking" ADD COLUMN     "client_source" TEXT NOT NULL,
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "deadline" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "editor_name" TEXT NOT NULL,
ADD COLUMN     "end_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "location" TEXT NOT NULL,
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "note" TEXT,
ADD COLUMN     "number_of_people" INTEGER NOT NULL,
ADD COLUMN     "package_id" TEXT,
ADD COLUMN     "package_name" TEXT NOT NULL,
ADD COLUMN     "package_price" INTEGER NOT NULL,
ADD COLUMN     "photographer_name" TEXT NOT NULL,
ADD COLUMN     "session_type" TEXT NOT NULL,
ADD COLUMN     "start_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "status" "BookingStatus" NOT NULL DEFAULT 'INQUIRY',
ADD COLUMN     "total_price" INTEGER NOT NULL,
ADD COLUMN     "university_or_agency" TEXT NOT NULL,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "user_id" TEXT NOT NULL,
ADD COLUMN     "whatsapp" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "plan" "Plan" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "pro_ends_at" TIMESTAMP(3),
ADD COLUMN     "trial_ends_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "plan_token" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "duration_days" INTEGER,
    "note" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),
    "used_at" TIMESTAMP(3),
    "used_by_id" TEXT,

    CONSTRAINT "plan_token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookingPackage" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookingPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "packageItem" (
    "id" TEXT NOT NULL,
    "booking_package_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "packageItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment" (
    "id" TEXT NOT NULL,
    "payment_no" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "payment_at" TIMESTAMP(3) NOT NULL,
    "paid" INTEGER NOT NULL,
    "note" TEXT,
    "type" "PaymentType" NOT NULL,

    CONSTRAINT "payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "additionalCost" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "additionalCost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "additionalCostBooking" (
    "id" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "note" TEXT,
    "additional_cost_id" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "additionalCostBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "workflow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflowBooking" (
    "id" TEXT NOT NULL,
    "deadline" TIMESTAMP(3),
    "finish_at" TIMESTAMP(3),
    "drive_url" TEXT,
    "workflow_id" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,

    CONSTRAINT "workflowBooking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "plan_token_code_key" ON "plan_token"("code");

-- CreateIndex
CREATE INDEX "plan_token_used_by_id_idx" ON "plan_token"("used_by_id");

-- CreateIndex
CREATE INDEX "bookingPackage_user_id_idx" ON "bookingPackage"("user_id");

-- CreateIndex
CREATE INDEX "packageItem_booking_package_id_idx" ON "packageItem"("booking_package_id");

-- CreateIndex
CREATE INDEX "payment_booking_id_idx" ON "payment"("booking_id");

-- CreateIndex
CREATE UNIQUE INDEX "payment_booking_id_payment_no_key" ON "payment"("booking_id", "payment_no");

-- CreateIndex
CREATE INDEX "additionalCost_user_id_idx" ON "additionalCost"("user_id");

-- CreateIndex
CREATE INDEX "additionalCostBooking_additional_cost_id_idx" ON "additionalCostBooking"("additional_cost_id");

-- CreateIndex
CREATE INDEX "additionalCostBooking_booking_id_idx" ON "additionalCostBooking"("booking_id");

-- CreateIndex
CREATE UNIQUE INDEX "additionalCostBooking_additional_cost_id_booking_id_key" ON "additionalCostBooking"("additional_cost_id", "booking_id");

-- CreateIndex
CREATE INDEX "workflow_user_id_idx" ON "workflow"("user_id");

-- CreateIndex
CREATE INDEX "workflowBooking_workflow_id_idx" ON "workflowBooking"("workflow_id");

-- CreateIndex
CREATE INDEX "workflowBooking_booking_id_idx" ON "workflowBooking"("booking_id");

-- CreateIndex
CREATE UNIQUE INDEX "workflowBooking_workflow_id_booking_id_key" ON "workflowBooking"("workflow_id", "booking_id");

-- CreateIndex
CREATE INDEX "booking_user_id_start_at_idx" ON "booking"("user_id", "start_at");

-- CreateIndex
CREATE INDEX "booking_user_id_status_idx" ON "booking"("user_id", "status");

-- CreateIndex
CREATE INDEX "booking_package_id_idx" ON "booking"("package_id");

-- AddForeignKey
ALTER TABLE "plan_token" ADD CONSTRAINT "plan_token_used_by_id_fkey" FOREIGN KEY ("used_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookingPackage" ADD CONSTRAINT "bookingPackage_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "packageItem" ADD CONSTRAINT "packageItem_booking_package_id_fkey" FOREIGN KEY ("booking_package_id") REFERENCES "bookingPackage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "bookingPackage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "additionalCost" ADD CONSTRAINT "additionalCost_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "additionalCostBooking" ADD CONSTRAINT "additionalCostBooking_additional_cost_id_fkey" FOREIGN KEY ("additional_cost_id") REFERENCES "additionalCost"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "additionalCostBooking" ADD CONSTRAINT "additionalCostBooking_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow" ADD CONSTRAINT "workflow_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflowBooking" ADD CONSTRAINT "workflowBooking_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "workflow"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflowBooking" ADD CONSTRAINT "workflowBooking_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
