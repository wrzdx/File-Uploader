import { Router } from "express"
import controller from "../controllers/controller.js"

const router = Router()

router.get("/", controller.getHome)
router.get("/login", controller.getLogin)
router.get("/sign-up", controller.getSignUp)
router.get("/logout", controller.getLogout)
router.get("/folders/*path", controller.getFolder)
router.get("/download/:id", controller.getDownload)
router.get("/{*unknown}", controller.getHome)
router.post("/login", controller.postLogin)
router.post("/sign-up", controller.postSignUp)
router.post("/upload-file", controller.postUpload)
router.post("/newfolder", controller.postCreateFolder)
router.post("/rename", controller.postRename)
router.post("/delete", controller.postDelete)
router.post('/share-folder', controller.postShareLink)

export default router
