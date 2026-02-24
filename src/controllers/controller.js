import passport from "passport"
import bcrypt from "bcryptjs"
import path from "path"
import { EntityType, prisma } from "../lib/prisma.js"
import { checkAuthentication } from "../middlewares/middlewares.js"
import { matchedData, param, query } from "express-validator"
import { formatDate, formatSize, parsePath } from "../utils/utils.js"
import upload from "../lib/multer.js"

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
  async (req, res) => {
    const { upload, newfolder } = matchedData(req)
    const decodedPath = "/" + req.params.path.join("/")
    const children = await prisma.$queryRaw`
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

    SELECT * FROM "Entity" WHERE parent_id IN (SELECT id
    FROM tree WHERE path=${decodedPath} AND type='FOLDER');
    `

    res.render("index", {
      title: "File Uploader | Home",
      page: "explorer",
      path: decodedPath,
      currentUser: req.user,
      children,
      upload,
      newfolder,
      parsePath,
      formatDate,
      formatSize,
    })
  },
]

const postUpload = [
  checkAuthentication,
  upload.single("uploaded_file"),
  async (req, res) => {
    const decodedName = Buffer.from(req.file.originalname, "latin1").toString(
      "utf8",
    )

    const searchResult = await prisma.$queryRaw`
    WITH RECURSIVE tree AS (
      SELECT *, '/' || name AS path
      FROM "Entity"
      WHERE parent_id IS NULL

      UNION ALL

      SELECT e.*, tree.path || '/' || e.name AS path
      FROM "Entity" e
      JOIN tree ON e.parent_id = tree.id 
      WHERE ${req.body.path} LIKE tree.path || '/' || e.name || '%'
    ) 

    SELECT * FROM tree WHERE path=${req.body.path} AND type='FOLDER';
    `

    const parent = searchResult[0]

    await prisma.entity.create({
      data: {
        name: decodedName,
        type: EntityType.FILE,
        source_url: req.file.filename,
        size: req.file.size,
        parent: parent ? { connect: { id: parent.id } } : undefined,
        owner: { connect: { id: req.user.id } },
      },
    })
    res.redirect("/folders" + req.body.path)
  },
]

const postCreateFolder = [
  checkAuthentication,
  async (req, res) => {
    const searchResult = await prisma.$queryRaw`
    WITH RECURSIVE tree AS (
      SELECT *, '/' || name AS path
      FROM "Entity"
      WHERE parent_id IS NULL

      UNION ALL

      SELECT e.*, tree.path || '/' || e.name AS path
      FROM "Entity" e
      JOIN tree ON e.parent_id = tree.id 
      WHERE ${req.body.path} LIKE tree.path || '/' || e.name || '%'
    ) 

    SELECT * FROM tree WHERE path=${req.body.path} AND type='FOLDER';
    `
    // console.log(req.body.path)

    const parent = searchResult[0]
    // console.log(parent)
    await prisma.entity.create({
      data: {
        name: req.body.name,
        type: EntityType.FOLDER,
        parent: parent ? { connect: { id: parent.id } } : undefined,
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
    const filePath = path.join(process.cwd(), "uploads", file.source_url)
    res.download(filePath, file.name)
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
}
