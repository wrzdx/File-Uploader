import passport from "passport"
import bcrypt from "bcryptjs"
import path from "path"
import { EntityType, prisma } from "../lib/prisma.js"
import { checkAuthentication } from "../middlewares/middlewares.js"
import { matchedData, param, query } from "express-validator"
import { formatDate, formatSize, parsePath } from "../utils/utils.js"
import upload from "../lib/multer.js"
import { unlink } from "fs/promises"


const getHome = [
  checkAuthentication,
  (req, res) => res.redirect("/folders/" + req.user.username),
]

const getLogin = (req, res) => {
  res.render("index", {
    title: "File Uploader | Login",
    page: "login",
  })
}

const getSignUp = (req, res) => {
  res.render("index", {
    title: "File Uploader | Sign Up",
    page: "signup",
  })
}

const getLogout = (req, res) => {
  req.logout((err) => {
    if (err) {
      return next(err)
    }
    res.redirect("/")
  })
}

const postSignUp = async (req, res) => {
  const { password, username } = req.body
  const hashedPassword = await bcrypt.hash(password, 10)
  await prisma.user.create({
    data: {
      username,
      password: hashedPassword,
      entities: {
        create: { type: EntityType.FOLDER, name: username },
      },
    },
  })
  res.redirect("/login")
}

const postLogin = passport.authenticate("local", {
  successRedirect: "/",
  failureRedirect: "/login",
  failureMessage: true,
})

const getFolder = [
  checkAuthentication,
  query("upload")
    .optional()
    .isBoolean()
    .withMessage("Incorrect query")
    .toBoolean(),
  query("newfolder")
    .optional()
    .isBoolean()
    .withMessage("Incorrect query")
    .toBoolean(),
  query("sort").optional(),
  query("desc").optional().toBoolean(),
  async (req, res) => {
    const { upload, newfolder, sort, desc } = matchedData(req)
    const decodedPath = "/" + req.params.path.join("/")
    const [parent, ...children] = await prisma.$queryRaw`
    WITH RECURSIVE tree AS (
      SELECT *, '/' || name AS path
      FROM "Entity"
      WHERE parent_id IS NULL

      UNION ALL

      SELECT e.*, tree.path || '/' || e.name AS path
      FROM "Entity" e
      JOIN tree ON e.parent_id = tree.id 
      WHERE ${decodedPath} LIKE tree.path || '/' || e.name || '%'
    ) 

    SELECT * 
    FROM "Entity"
    WHERE id IN (
      SELECT id FROM tree WHERE path = ${decodedPath} AND type='FOLDER'
      UNION
      SELECT id FROM "Entity"
      WHERE parent_id IN (
        SELECT id FROM tree WHERE path = ${decodedPath} AND type='FOLDER'
      )
    ) 
    `
    children.sort((a, b) => {
      if (a[sort] < b[sort]) return desc ? 1 : -1
      if (a[sort] > b[sort]) return desc ? -1 : 1
      return 0
    })
    res.render("index", {
      title: "File Uploader | Home",
      page: "explorer",
      path: decodedPath,
      currentUser: req.user,
      parent,
      children,
      upload,
      newfolder,
      desc: !!desc,
      parsePath,
      formatDate,
      formatSize,
    })
  },
]

const getFolderContent = [
  checkAuthentication,
  async (req, res) => {
    const content = await prisma.entities.findMand({
      where: {
        parent_id: +req.params.id,
        type: EntityType.FOLDER,
      },
    })
    res.json(content)
  },
]

const postUpload = [
  checkAuthentication,
  upload.single("uploaded_file"),
  async (req, res) => {
    const decodedName = Buffer.from(req.file.originalname, "latin1").toString(
      "utf8",
    )

    await prisma.entity.create({
      data: {
        name: decodedName,
        type: EntityType.FILE,
        source_url: req.file.path,
        size: req.file.size,
        parent: { connect: { id: +req.body.parent_id } },
        owner: { connect: { id: req.user.id } },
      },
    })
    res.redirect("/folders" + req.body.path)
  },
]

const postCreateFolder = [
  checkAuthentication,
  async (req, res) => {
    await prisma.entity.create({
      data: {
        name: req.body.name,
        type: EntityType.FOLDER,
        parent: { connect: { id: +req.body.parent_id } },
        owner: { connect: { id: req.user.id } },
      },
    })
    res.redirect("/folders" + req.body.path)
  },
]

const getDownload = [
  checkAuthentication,
  param("id").toInt(),
  async (req, res) => {
    const { id } = matchedData(req)
    const file = await prisma.entity.findUnique({
      where: {
        id,
      },
    })
    const filePath = path.join(process.cwd(), file.source_url)
    res.download(filePath, file.name)
  },
]

const postRename = [
  checkAuthentication,
  async (req, res) => {
    await prisma.entity.update({
      where: {
        id: +req.body.id,
      },
      data: {
        name: req.body.newname,
      },
    })
    res.redirect("/folders" + req.body.path)
  },
]

const postDelete = [
  checkAuthentication,
  async (req, res) => {
    const deleted = await prisma.$queryRaw`
      WITH RECURSIVE tree AS (
        SELECT *, '/' || name AS path
        FROM "Entity"
        WHERE id=${req.body.id}

        UNION ALL

        SELECT e.*, tree.path || '/' || e.name AS path
        FROM "Entity" e
        JOIN tree ON e.parent_id = tree.id 
      ) 

      DELETE FROM "Entity" WHERE id IN (SELECT id FROM tree)
      RETURNING *;
    `
    await Promise.all(
      deleted
        .filter((e) => e.type === EntityType.FILE)
        .map((e) =>
          unlink(e.source_url).catch(() => {}),
        ),
    )
    res.redirect("/folders" + req.body.path)
  },
]

export default {
  getHome,
  getLogin,
  getSignUp,
  postSignUp,
  postLogin,
  getLogout,
  getFolder,
  postUpload,
  postCreateFolder,
  getDownload,
  postRename,
  postDelete,
  getFolderContent,
}
