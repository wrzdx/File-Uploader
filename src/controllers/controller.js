import passport from "passport"
import bcrypt from "bcryptjs"
import { prisma } from "../lib/prisma.js"
import { checkAuthentication } from "../middlewares/middlewares.js"
import { matchedData, query } from "express-validator"
import { parsePath } from "../utils/utils.js"

const getHome = [
  checkAuthentication,
  (req, res) => res.redirect("/" + req.user.username),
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
    res.render("index", {
      title: "File Uploader | Home",
      page: "explorer",
      path: req.path,
      currentUser: req.user,
      entries: [],
      upload,
      newfolder,
      parsePath
    })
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
}
