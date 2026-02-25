-- AddForeignKey
ALTER TABLE "ShareLink" ADD CONSTRAINT "ShareLink_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "Entity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShareLink" ADD CONSTRAINT "ShareLink_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
