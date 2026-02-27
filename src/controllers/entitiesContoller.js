import path from "path"
import crypto from "crypto"
import { EntityType } from "../lib/prisma.js"
import {
  checkAccess,
  checkAuthentication,
  folderExists,
} from "../middlewares/middlewares.js"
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
import supabaseAdmin from "../lib/supabase.js"

const getFolder = [
  checkAuthentication,
  validateGetFolder,
  folderExists,
  checkAccess,
  async (req, res) => {
    const flashErrors = req.query.errorMsgs ? [req.query.errorMsgs] : []

    const errorMsgs = [
      ...validationResult(req)
        .formatWith((error) => error.msg)
        .array(),
      ...flashErrors,
    ]

    if (errorMsgs.length !== 0) {
      return res.render("index", {
        title: "File Uploader | Error",
        currentUser: req.user,
        errorMsgs: JSON.stringify(errorMsgs),
      })
    }

    const { upload, newfolder, sort, desc, path } = matchedData(req)

    const parent = req.folder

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
      throw new Error(
        errors
          .array()
          .map((e) => e.msg)
          .join(", "),
      )
    }
    const { parent_id, path } = matchedData(req)
    const folder = await entityService.getEntity(parent_id)
    if (!folder) {
      throw new Error("Folder not found")
    }
    if (folder.owner_id !== req.user.id) {
      throw new Error("Don't have access")
    }
    await entityService.uploadFile(req.file, parent_id, req.user.id)
    res.redirect("/folders" + path)
  },
]

const postCreateFolder = [
  checkAuthentication,
  validateParentId,
  validatePath,
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Empty name")
    .bail()
    .not()
    .contains("/")
    .withMessage("Name can't contain /"),
  async (req, res) => {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      throw new Error(
        errors
          .array()
          .map((e) => e.msg)
          .join(", "),
      )
    }
    const { parent_id, path, name } = matchedData(req)
    const folder = await entityService.getEntity(parent_id)
    if (!folder) {
      throw new Error("Folder not found")
    }
    if (folder.owner_id !== req.user.id) {
      throw new Error("Don't have access")
    }
    await entityService.createFolder(name, parent_id, req.user.id)
    res.redirect("/folders" + path)
  },
]

const getDownload = [
  param("id").isInt().withMessage("Invalid id").toInt(),
  async (req, res) => {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      throw new Error(
        errors
          .array()
          .map((e) => e.msg)
          .join(", "),
      )
    }
    const { id } = matchedData(req)
    const file = await entityService.getEntity(id)
    if (!file || file.type !== EntityType.FILE) {
      throw new Error("File not found")
    }
    const encoded = encodeURIComponent(file.name)

    if (file.owner_id !== req.user?.id) {
      const { token } = req.query

      if (token) {
        const shareLink = await entityService.getShareLink(token)
        if (shareLink?.owner_id === file.owner_id) {
          const { data, error } = await supabaseAdmin.storage
            .from("files")
            .download(file.storage_key)

          res.setHeader(
            "Content-Disposition",
            `attachment; filename*=UTF-8''${encoded}`,
          )
          res.send(Buffer.from(await data.arrayBuffer()))
        }
      }

      throw new Error("Don't have access")
    }
    const { data, error } = await supabaseAdmin.storage
      .from("files")
      .download(file.storage_key)

    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encoded}`,
    )
    res.send(Buffer.from(await data.arrayBuffer()))
  },
]

const postRename = [
  checkAuthentication,
  body("id").isInt().withMessage("Invalid id").toInt(),
  body("newname")
    .trim()
    .notEmpty()
    .withMessage("Empty name")
    .bail()
    .not()
    .contains("/")
    .withMessage("Name can't contain /"),
  validatePath,
  async (req, res) => {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      throw new Error(
        errors
          .array()
          .map((e) => e.msg)
          .join(", "),
      )
    }
    const { newname, id, path } = matchedData(req)
    const entity = await entityService.getEntity(id)
    if (!entity) {
      throw new Error("Entity not found")
    }
    if (entity.owner_id !== req.user.id) {
      throw new Error("Don't have access")
    }
    await entityService.renameEntity(id, newname)
    res.redirect("/folders" + path)
  },
]

const postDelete = [
  checkAuthentication,
  body("id").isInt().withMessage("Invalid id").toInt(),
  validatePath,
  async (req, res) => {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      throw new Error(
        errors
          .array()
          .map((e) => e.msg)
          .join(", "),
      )
    }
    const { id, path } = matchedData(req)
    const entity = await entityService.getEntity(id)
    if (!entity) {
      throw new Error("Entity not found")
    }
    if (entity.owner_id !== req.user.id) {
      throw new Error("Don't have access")
    }
    const deleted = await entityService.deleteEntity(id)
    const files = deleted.filter((e) => e.type === EntityType.FILE)

    ;(await supabaseAdmin.storage
      .from("files")
      .remove(files.map((e) => e.storage_key))
      .catch(() => {}),
      res.redirect("/folders" + path))
  },
]

const postShareLink = [
  checkAuthentication,
  body("duration").isInt({ gt: 0 }).withMessage("Invalid duration").toInt(),
  body("id").isInt().withMessage("Invalid id").toInt(),
  async (req, res) => {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      throw new Error(
        errors
          .array()
          .map((e) => e.msg)
          .join(", "),
      )
    }
    const { id, duration } = matchedData(req)
    const entity = await entityService.getEntity(id)
    if (!entity) {
      throw new Error("Entity not found")
    }
    if (entity.type !== EntityType.FOLDER) {
      throw new Error("Entity is not folder")
    }
    if (entity.owner_id !== req.user.id) {
      throw new Error("Don't have access")
    }
    const expiresAt = new Date(Date.now() + duration * 60 * 1000)
    const token = crypto.randomBytes(32).toString("hex")
    const shareLink = await entityService.createShareLink(
      token,
      entity.parent_id,
      req.user.id,
      expiresAt,
    )

    res.json(shareLink.token)
  },
]

const getFolderByShareLink = [
  validateGetFolder,
  async (req, res) => {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      throw new Error(
        errors
          .array()
          .map((e) => e.msg)
          .join(", "),
      )
    }
    const { token } = req.params
    const shareLink = await entityService.getShareLink(token)
    if (!shareLink) {
      throw new Error("Share link not found")
    }

    if (shareLink.expires_at < Date.now()) {
      throw new Error("Share link expired")
    }

    const { sort, desc, path } = matchedData(req)
    if (path === "") {
      return res.redirect(`/share-folder/${token}/${shareLink.owner.username}`)
    }

    const parent = await entityService.getFolderByPath(
      path,
      shareLink.folder_id,
    )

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
      shareLink,
      desc: !!desc,
      parsePath,
      formatDate,
      formatSize,
    })
  },
]

export default {
  getFolder,
  postUpload,
  postCreateFolder,
  getDownload,
  postRename,
  postDelete,
  postShareLink,
  getFolderByShareLink,
}
