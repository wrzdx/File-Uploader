/*
  Warnings:

  - A unique constraint covering the columns `[name,type,parent_id]` on the table `Entity` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Entity_name_type_parent_id_key" ON "Entity"("name", "type", "parent_id");
