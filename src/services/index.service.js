import bcrypt from "bcryptjs"
import { EntityType, prisma } from "../lib/prisma.js"

async function createUser(username, password) {
  const hashedPassword = await bcrypt.hash(password, 10)
  await prisma.$transaction(async (tx) => {
    const root_folder = await tx.entity.findFirst({
      where: { parent_id: null },
    })
    if (!root_folder) {
      throw new Error("Root folder not found")
    }
    const user = await tx.user.create({
      data: {
        username,
        password: hashedPassword,
      },
    })


    await tx.entity.create({
      data: {
        name: user.username,
        type: EntityType.FOLDER,
        parent: { connect: { id: root_folder.id } },
        owner: { connect: { id: user.id } },
      },
    })
  })
}

export default {createUser}