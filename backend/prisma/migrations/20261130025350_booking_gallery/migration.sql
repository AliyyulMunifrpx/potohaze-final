/*
  Warnings:

  - You are about to drop the column `drive_url` on the `workflowBooking` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "workflowBooking" DROP COLUMN "drive_url";

-- CreateTable
CREATE TABLE "bookingGallery" (
    "id" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "drive_url" TEXT NOT NULL,
    "quota" INTEGER,
    "duration_days" INTEGER NOT NULL DEFAULT 7,
    "opens_at" TIMESTAMP(3),
    "select_until" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookingGallery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bookingGallery_booking_id_key" ON "bookingGallery"("booking_id");

-- AddForeignKey
ALTER TABLE "bookingGallery" ADD CONSTRAINT "bookingGallery_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
