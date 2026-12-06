/*
  Warnings:

  - A unique constraint covering the columns `[tracking_token]` on the table `booking` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "booking" ADD COLUMN     "tracking_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tracking_token" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "booking_tracking_token_key" ON "booking"("tracking_token");
