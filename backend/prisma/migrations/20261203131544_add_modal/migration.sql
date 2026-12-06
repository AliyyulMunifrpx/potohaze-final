-- CreateTable
CREATE TABLE "modalTemplateItem" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "modalTemplateItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookingModalItem" (
    "id" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "order" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookingModalItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "modalTemplateItem_user_id_idx" ON "modalTemplateItem"("user_id");

-- CreateIndex
CREATE INDEX "bookingModalItem_booking_id_idx" ON "bookingModalItem"("booking_id");

-- AddForeignKey
ALTER TABLE "modalTemplateItem" ADD CONSTRAINT "modalTemplateItem_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookingModalItem" ADD CONSTRAINT "bookingModalItem_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
