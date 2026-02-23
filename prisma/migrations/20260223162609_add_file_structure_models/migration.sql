-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('FOLDER', 'FILE');

-- CreateTable
CREATE TABLE "Entity" (
    "id" SERIAL NOT NULL,
    "path" TEXT NOT NULL,
    "type" "EntityType" NOT NULL,
    "source_url" TEXT,
    "parent_id" INTEGER,
    "owner_id" INTEGER NOT NULL,

    CONSTRAINT "Entity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Entity_path_key" ON "Entity"("path");

-- CreateIndex
CREATE UNIQUE INDEX "Entity_owner_id_key" ON "Entity"("owner_id");

-- AddForeignKey
ALTER TABLE "Entity" ADD CONSTRAINT "Entity_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "Entity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entity" ADD CONSTRAINT "Entity_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
