import { Router } from "express";
import controller from "../controllers/controller.js";

const router = Router()

router.get("/", controller.getHome)
router.get("/login", controller.getLogin)
router.get("/sign-up", controller.getSignUp)

export default router