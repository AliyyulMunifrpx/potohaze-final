-- DropForeignKey
ALTER TABLE "additionalCostBooking"
DROP CONSTRAINT "additionalCostBooking_additional_cost_id_fkey";

-- AlterTable
ALTER TABLE "additionalCostBooking"
ADD COLUMN "name" TEXT,
ALTER COLUMN "additional_cost_id"
DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "additionalCostBooking"
ADD CONSTRAINT "additionalCostBooking_additional_cost_id_fkey" FOREIGN KEY ("additional_cost_id") REFERENCES "additionalCost" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "additionalCostBooking"
ADD CONSTRAINT "additionalCostBooking_exactly_one_kind" CHECK (
    ("additional_cost_id" IS NULL) <> ("name" IS NULL)
);