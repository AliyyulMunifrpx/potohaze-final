/*
  Warnings:

  - You are about to drop the column `emai` on the `user` table. All the data in the column will be lost.
  - Added the required column `email` to the `user` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "user" DROP COLUMN "emai",
ADD COLUMN     "email" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "booking" (
    "id" TEXT NOT NULL,

    CONSTRAINT "booking_pkey" PRIMARY KEY ("id")
);
