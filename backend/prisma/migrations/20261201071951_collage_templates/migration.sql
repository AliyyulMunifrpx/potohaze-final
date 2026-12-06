-- CreateTable
CREATE TABLE "collageTemplate" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "preview_url" TEXT,
    "pro_required" BOOLEAN NOT NULL DEFAULT false,
    "fields" JSONB NOT NULL,
    "layout" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collageTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "collageTemplate_key_key" ON "collageTemplate"("key");

-- CreateIndex
CREATE INDEX "collageTemplate_is_active_sort_order_idx" ON "collageTemplate"("is_active", "sort_order");
