-- CreateEnum
CREATE TYPE "PostSection" AS ENUM ('BLOG', 'CURRENT_AFFAIRS', 'RESOURCES');

-- AlterTable
ALTER TABLE "Post" ADD COLUMN "section" "PostSection" NOT NULL DEFAULT 'BLOG';

-- CreateIndex
CREATE INDEX "Post_section_isPublished_publishedAt_idx" ON "Post"("section", "isPublished", "publishedAt");
