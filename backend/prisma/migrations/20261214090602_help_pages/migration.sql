-- CreateTable
CREATE TABLE "helpPage" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "blocks" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "helpPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "helpAsset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "helpAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "helpPageAsset" (
    "page_id" TEXT NOT NULL,
    "asset_id" TEXT NOT NULL,

    CONSTRAINT "helpPageAsset_pkey" PRIMARY KEY ("page_id","asset_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "helpPage_key_key" ON "helpPage"("key");

-- CreateIndex
CREATE INDEX "helpPage_is_active_sort_order_idx" ON "helpPage"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "helpAsset_path_key" ON "helpAsset"("path");

-- CreateIndex
CREATE INDEX "helpPageAsset_asset_id_idx" ON "helpPageAsset"("asset_id");

-- AddForeignKey
ALTER TABLE "helpPageAsset" ADD CONSTRAINT "helpPageAsset_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "helpPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "helpPageAsset" ADD CONSTRAINT "helpPageAsset_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "helpAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
