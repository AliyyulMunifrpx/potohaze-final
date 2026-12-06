-- AlterTable
ALTER TABLE "bookingPackage" ADD COLUMN "tag" TEXT;

CREATE UNIQUE INDEX "bookingPackage_user_id_tag_unique" ON "bookingPackage" ("user_id")
WHERE
    "tag" IS NOT NULL;