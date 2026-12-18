-- DropIndex
DROP INDEX "workflowBooking_booking_id_idx";

-- AlterTable
ALTER TABLE "workflowBooking"
ADD COLUMN "name" TEXT,
ADD COLUMN "order" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "workflow_id"
DROP NOT NULL;

-- CreateIndex
CREATE INDEX "workflowBooking_booking_id_order_idx" ON "workflowBooking" ("booking_id", "order");

-- 1) Baris lama: urutan di booking = urutan template-nya (tanpa ini semua baris lama bernilai 0 dan urutannya
--    jatuh ke tie-break id, alias acak).
UPDATE "workflowBooking" wb
  SET "order" = w."order"
  FROM "workflow" w
  WHERE wb."workflow_id" = w."id";

-- 2) Pengaman: tiap baris harus punya tahap dari template ATAU nama sendiri (custom).
ALTER TABLE "workflowBooking"
ADD CONSTRAINT "workflowBooking_template_or_name" CHECK (
    "workflow_id" IS NOT NULL
    OR "name" IS NOT NULL
);