/*
  Warnings:

  - You are about to drop the column `path` on the `Entity` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Entity_path_key";

-- AlterTable
ALTER TABLE "Entity" DROP COLUMN "path";
