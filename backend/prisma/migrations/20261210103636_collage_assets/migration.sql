-- CreateTable
CREATE TABLE "collageAsset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collageAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collageTemplateAsset" (
    "template_id" TEXT NOT NULL,
    "asset_id" TEXT NOT NULL,

    CONSTRAINT "collageTemplateAsset_pkey" PRIMARY KEY ("template_id","asset_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "collageAsset_path_key" ON "collageAsset"("path");

-- CreateIndex
CREATE INDEX "collageTemplateAsset_asset_id_idx" ON "collageTemplateAsset"("asset_id");

-- CreateIndex
CREATE INDEX "payment_payment_at_idx" ON "payment"("payment_at");

-- AddForeignKey
ALTER TABLE "collageTemplateAsset" ADD CONSTRAINT "collageTemplateAsset_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "collageTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collageTemplateAsset" ADD CONSTRAINT "collageTemplateAsset_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "collageAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
