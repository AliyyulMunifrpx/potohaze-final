/*
  Warnings:

  - You are about to drop the column `slug` on the `bookingForm` table. All the data in the column will be lost.
  - You are about to drop the column `slug` on the `companyProfile` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[public_slug]` on the table `user` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "bookingForm_slug_key";

-- DropIndex
DROP INDEX "companyProfile_slug_key";

-- AlterTable
ALTER TABLE "bookingForm" DROP COLUMN "slug";

-- AlterTable
ALTER TABLE "companyProfile" DROP COLUMN "slug";

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "public_slug" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "user_public_slug_key" ON "user"("public_slug");
