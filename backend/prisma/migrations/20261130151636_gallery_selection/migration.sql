-- AlterTable
ALTER TABLE "bookingGallery" ADD COLUMN     "drive_folder_id" TEXT,
ADD COLUMN     "selected_at" TIMESTAMP(3),
ADD COLUMN     "selected_items" JSONB;
