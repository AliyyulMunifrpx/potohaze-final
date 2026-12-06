-- CreateTable
CREATE TABLE "comproTemplate" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "preview_url" TEXT,
    "schema" JSONB NOT NULL,
    "schema_version" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comproTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companyProfile" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "content" JSONB NOT NULL DEFAULT '{}',
    "published_content" JSONB,
    "published_template_key" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "companyProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comproAsset" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comproAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "comproTemplate_key_key" ON "comproTemplate"("key");

-- CreateIndex
CREATE UNIQUE INDEX "companyProfile_user_id_key" ON "companyProfile"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "companyProfile_slug_key" ON "companyProfile"("slug");

-- CreateIndex
CREATE INDEX "companyProfile_template_id_idx" ON "companyProfile"("template_id");

-- CreateIndex
CREATE UNIQUE INDEX "comproAsset_path_key" ON "comproAsset"("path");

-- CreateIndex
CREATE INDEX "comproAsset_user_id_idx" ON "comproAsset"("user_id");

-- AddForeignKey
ALTER TABLE "companyProfile" ADD CONSTRAINT "companyProfile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "companyProfile" ADD CONSTRAINT "companyProfile_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "comproTemplate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comproAsset" ADD CONSTRAINT "comproAsset_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
