import passport from "passport"
import bcrypt from "bcryptjs"
import { EntityType, prisma } from "../lib/prisma.js"
import { checkAuthentication } from "../middlewares/middlewares.js"
import { matchedData, validationResult } from "express-validator"
import { validateUser } from "../validators/indexValidator.js"

const getHome = [
  checkAuthentication,
  (req, res) => res.redirect("/folders/" + req.user.username),
]

const getLogin = (req, res) => {
  const errorMessages = req.session.messages
  req.session.messages = []
  res.render("index", {
    title: "File Uploader | Login",
    page: "login",
    errorMessages,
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

const postSignUp = [
  validateUser,
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      const { username } = req.body
      return res.render("index", {
        title: "File Uploader | Sign Up",
        page: "signup",
        errorMessages: errors.array().map((err) => err.msg),
        defaults: { username },
      })
    }
    const { password, username } = matchedData(req)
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
  },
]

const postLogin = passport.authenticate("local", {
  successRedirect: "/",
  failureRedirect: "/login",
  failureMessage: true,
})

export default {
  getHome,
  getLogin,
  getLogout,
  getSignUp,
  postLogin,
  postSignUp,
}
