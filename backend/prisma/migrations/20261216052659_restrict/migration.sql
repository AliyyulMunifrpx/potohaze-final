-- DropForeignKey
ALTER TABLE "additionalCostBooking" DROP CONSTRAINT "additionalCostBooking_additional_cost_id_fkey";

-- AddForeignKey
ALTER TABLE "additionalCostBooking" ADD CONSTRAINT "additionalCostBooking_additional_cost_id_fkey" FOREIGN KEY ("additional_cost_id") REFERENCES "additionalCost"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
