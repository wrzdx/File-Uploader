import path from "path"
import { EntityType } from "../lib/prisma.js"
import { checkAuthentication } from "../middlewares/middlewares.js"
import { body, matchedData, param, validationResult } from "express-validator"
import { formatDate, formatSize, parsePath } from "../utils/utils.js"
import upload from "../lib/multer.js"
import { unlink } from "fs/promises"
import {
  validateGetFolder,
  validateParentId,
  validatePath,
} from "../validators/entitiesValidator.js"
import entityService from "../services/entity.service.js"

const getFolder = [
  checkAuthentication,
  validateGetFolder,
  async (req, res) => {
    const flashErrors = req.query.errorMsgs
      ? JSON.parse(decodeURIComponent(req.query.errorMsgs))
      : []
    const errorMsgs = [
      ...validationResult(req)
        .formatWith((error) => error.msg)
        .array(),
      ...flashErrors,
    ]

    if (errorMsgs.length !== 0) {
      return res.render("index", {
        title: "File Uploader | Error",
        errorMsgs,
      })
    }

    const { upload, newfolder, sort, desc, path } = matchedData(req)

    const parent = await entityService.getFolderByPath(path)
    if (!parent) {
      throw new Error("Folder not found")
    }
    parent.children.sort((a, b) => {
      if (a[sort] < b[sort]) return desc ? 1 : -1
      if (a[sort] > b[sort]) return desc ? -1 : 1
      return 0
    })
    res.render("index", {
      title: "File Uploader | Home",
      page: "explorer",
      currentUser: req.user,
      path,
      parent,
      upload,
      newfolder,
      desc: !!desc,
      parsePath,
      formatDate,
      formatSize,
    })
  },
]

const postUpload = [
  checkAuthentication,
  upload.single("uploaded_file"),
  validateParentId,
  validatePath,
  async (req, res) => {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      if (req.file) {
        await unlink(req.file.path)
      }

      return next(
        new Error(
          errors
            .array()
            .map((e) => e.msg)
            .join(", "),
        ),
      )
    }
    const { parent_id, path } = matchedData(req)
    await entityService.uploadFile(req.file, parent_id, req.user.id)
    res.redirect("/folders" + path)
  },
]

const postCreateFolder = [
  checkAuthentication,
  validateParentId,
  validatePath,
  body("name").not().contains("/"),
  async (req, res) => {
    const { parent_id, path, name } = matchedData(req)
    await entityService.createFolder(name, parent_id, req.user.id)
    res.redirect("/folders" + path)
  },
]

const getDownload = [
  checkAuthentication,
  param("id").isInt().withMessage("Invalid id").toInt(),
  async (req, res) => {
    const { id } = matchedData(req)
    const file = await entityService.getFile(id)
    const filePath = path.join(process.cwd(), file.source_url)
    res.download(filePath, file.name)
  },
]

const postRename = [
  checkAuthentication,
  body("id").isInt().withMessage("Invalid id").toInt(),
  body("newname").not().contains("/"),
  validatePath,
  async (req, res) => {
    const { newname, id, path } = matchedData(req)
    await entityService.renameEntity(id, newname)
    res.redirect("/folders" + path)
  },
]

const postDelete = [
  checkAuthentication,
  body("id").isInt().withMessage("Invalid id").toInt(),
  validatePath,
  async (req, res) => {
    const { id, path } = matchedData(req)
    const deleted = await entityService.deleteEntity(id)
    await Promise.all(
      deleted
        .filter((e) => e.type === EntityType.FILE)
        .map((e) => unlink(e.source_url).catch(() => {})),
    )
    res.redirect("/folders" + path)
  },
]

export default {
  getFolder,
  postUpload,
  postCreateFolder,
  getDownload,
  postRename,
  postDelete,
}
