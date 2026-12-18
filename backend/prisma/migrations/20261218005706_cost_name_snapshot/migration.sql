/*
Warnings:

- Made the column `name` on table `additionalCostBooking` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "additionalCostBooking"
DROP CONSTRAINT "additionalCostBooking_additional_cost_id_fkey";

-- 1. isi nama baris lama dari template-nya

UPDATE "additionalCostBooking" b SET "name" = c."name"
     FROM "additionalCost" c
     WHERE b."additional_cost_id" = c."id" AND b."name" IS NULL;

-- 2. CHECK lama ("tepat salah satu: template ATAU nama") tidak berlaku lagi: sekarang baris template juga punya nama

ALTER TABLE "additionalCostBooking"
DROP CONSTRAINT IF EXISTS "additionalCostBooking_exactly_one_kind";
-- AlterTable
ALTER TABLE "additionalCostBooking" ALTER COLUMN "name" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "additionalCostBooking"
ADD CONSTRAINT "additionalCostBooking_additional_cost_id_fkey" FOREIGN KEY ("additional_cost_id") REFERENCES "additionalCost" ("id") ON DELETE SET NULL ON UPDATE CASCADE;