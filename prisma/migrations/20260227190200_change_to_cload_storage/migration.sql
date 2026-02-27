/*
  Warnings:

  - You are about to drop the column `source_url` on the `Entity` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Entity" DROP COLUMN "source_url",
ADD COLUMN     "storage_key" TEXT;
