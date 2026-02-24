import { Router } from "express"
import controller from "../controllers/controller.js"

const router = Router()

router.get("/", controller.getHome)
router.get("/login", controller.getLogin)
router.get("/sign-up", controller.getSignUp)
router.get("/logout", controller.getLogout)
router.get("/folders/*path", controller.getFolder)
router.get("api/folders/:id", controller.getFolderContent)
router.get("/download/:id", controller.getDownload)
router.post("/login", controller.postLogin)
router.post("/sign-up", controller.postSignUp)
router.post("/upload-file", controller.postUpload)
router.post("/newfolder", controller.postCreateFolder)
router.post("/rename", controller.postRename)
router.post("/delete", controller.postDelete)

export default router
