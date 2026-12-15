-- CreateEnum
CREATE TYPE "BookingRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateTable
CREATE TABLE "bookingForm" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "intro_text" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookingForm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookingRequest" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" "BookingRequestStatus" NOT NULL DEFAULT 'PENDING',
    "name" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "instagram" TEXT,
    "package_id" TEXT NOT NULL,
    "package_name" TEXT NOT NULL,
    "package_price" INTEGER NOT NULL,
    "session_type" TEXT NOT NULL,
    "number_of_people" INTEGER NOT NULL,
    "university_or_agency" TEXT,
    "start_at" TIMESTAMP(3) NOT NULL,
    "end_at" TIMESTAMP(3),
    "location" TEXT NOT NULL,
    "note" TEXT,
    "booking_id" TEXT,
    "handled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bookingForm_user_id_key" ON "bookingForm"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "bookingForm_slug_key" ON "bookingForm"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "bookingRequest_booking_id_key" ON "bookingRequest"("booking_id");

-- CreateIndex
CREATE INDEX "bookingRequest_user_id_status_created_at_idx" ON "bookingRequest"("user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "bookingRequest_user_id_whatsapp_status_idx" ON "bookingRequest"("user_id", "whatsapp", "status");

-- AddForeignKey
ALTER TABLE "bookingForm" ADD CONSTRAINT "bookingForm_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookingRequest" ADD CONSTRAINT "bookingRequest_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
