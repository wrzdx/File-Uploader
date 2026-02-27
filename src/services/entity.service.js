import { EntityType, prisma } from "../lib/prisma.js"
import supabaseAdmin from "../lib/supabase.js"
import { randomUUID } from "crypto"

async function getFolderByPath(path, startFolderId) {
  startFolderId = startFolderId ?? 1
  const [parent, ...children] = await prisma.$queryRaw`
    WITH RECURSIVE tree AS (
      SELECT *, '' AS path
      FROM "Entity"
      WHERE id=${startFolderId}

      UNION ALL

      SELECT e.*, tree.path || '/' || e.name AS path
      FROM "Entity" e
      JOIN tree ON e.parent_id = tree.id 
      WHERE ${path} LIKE tree.path || '/' || e.name || '%'
    )
    SELECT * 
    FROM "Entity"
    WHERE id IN (
      SELECT id FROM tree WHERE path = ${path} AND type='FOLDER'
      UNION
      SELECT id FROM "Entity"
      WHERE parent_id IN (
        SELECT id FROM tree WHERE path = ${path} AND type='FOLDER'
      )
    ) ORDER BY id
    `
  if (!parent) return null
  parent.children = children
  return parent
}

async function uploadFile(file, parent_id, owner_id) {
  const decodedName = Buffer.from(file.originalname, "latin1").toString("utf8")
  const safeName = file.originalname.normalize("NFKD").replace(/[^\w.\-]/g, "_")

  const key = `${parent_id}/${randomUUID()}_${safeName}`

  const { data, error } = await supabaseAdmin.storage
    .from("files")
    .upload(key, file.buffer)

  await prisma.entity.create({
    data: {
      name: decodedName,
      type: EntityType.FILE,
      storage_key: key,
      size: file.size,
      parent: { connect: { id: parent_id } },
      owner: { connect: { id: owner_id } },
    },
  })
}

async function createFolder(name, parent_id, owner_id) {
  await prisma.entity.create({
    data: {
      name,
      type: EntityType.FOLDER,
      parent: { connect: { id: parent_id } },
      owner: { connect: { id: owner_id } },
    },
  })
}

async function getEntity(id) {
  return await prisma.entity.findUnique({
    where: {
      id,
    },
  })
}

async function renameEntity(id, newname) {
  await prisma.entity.update({
    where: { id },
    data: { name: newname },
  })
}

async function deleteEntity(id) {
  
  return await prisma.$queryRaw`
        WITH RECURSIVE tree AS (
          SELECT *, '/' || name AS path
          FROM "Entity"
          WHERE id=${id}
  
          UNION ALL
  
          SELECT e.*, tree.path || '/' || e.name AS path
          FROM "Entity" e
          JOIN tree ON e.parent_id = tree.id 
        ) 
  
        DELETE FROM "Entity" WHERE id IN (SELECT id FROM tree)
        RETURNING *;
      `
}

async function createShareLink(token, folder_id, owner_id, expires_at) {
  return await prisma.shareLink.create({
    data: {
      token,
      folder_id,
      owner_id,
      expires_at,
    },
  })
}

async function getShareLink(token) {
  return await prisma.shareLink.findFirst({
    where: {
      token,
    },
    include: {
      owner: true,
    },
  })
}

export default {
  getFolderByPath,
  uploadFile,
  createFolder,
  getEntity,
  renameEntity,
  deleteEntity,
  createShareLink,
  getShareLink,
  getFolderByPath,
}
