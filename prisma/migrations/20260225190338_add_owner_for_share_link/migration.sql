/*
  Warnings:

  - Added the required column `owner_id` to the `ShareLink` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "ShareLink" ADD COLUMN     "owner_id" INTEGER NOT NULL;
