import { matchedData } from "express-validator"
import entityService from "../services/entity.service.js"

const checkAuthentication = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next()
  }

  res.redirect("/login")
}

const folderExists = async (req, res, next) => {
  const { path } = matchedData(req)
  const folder = await entityService.getFolderByPath(path)

  if (!folder) {
    throw new Error("Folder not found")
  }

  req.folder = folder
  next()
}

const checkAccess = async (req, res, next) => {
  if (req.folder.owner_id !== req.user.id) {
    throw new Error("Don't have access")
  }
  next()
}

export { checkAuthentication, checkAccess, folderExists }
