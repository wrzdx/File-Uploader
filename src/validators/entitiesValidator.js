import { body, param, query } from "express-validator"
const sanitizeParamPath = param("path").customSanitizer((value) => {
  const path = "/" + value.join("/")
  if (path.endsWith("/")) {
    return path.slice(0, -1)
  }
  return path
})

const validateGetFolder = [
  query("upload")
    .optional()
    .isBoolean()
    .withMessage("Invalid upload query value")
    .toBoolean(),
  query("newfolder")
    .optional()
    .isBoolean()
    .withMessage("Invalid newfolder query value")
    .toBoolean(),
  query("sort")
    .optional()
    .isIn(["name", "size", "created_at"])
    .withMessage("Invalid sort option"),
  query("desc")
    .optional()
    .isBoolean()
    .withMessage("Invalid order option")
    .toBoolean(),
  sanitizeParamPath,
]

const validatePath = body("path")
  .custom((value) => {
    const pathRegex = /^\/(?:[^\/]+(?:\/[^\/]+)*)?\/?$/
    // console.log(value)
    if (!value.match(pathRegex)) {
      throw new Error("Invalid path")
    }

    return true
  })
  .customSanitizer((value) => {
    if (value !== "/" && value.endsWith("/")) {
      return value.slice(0, -1)
    }
    return value
  })

const validateParentId = body("parent_id")
  .isInt()
  .withMessage("Invalid parent id")
  .toInt()

export { validateGetFolder, validatePath, validateParentId, sanitizeParamPath }
