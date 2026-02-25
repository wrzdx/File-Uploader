import { body } from "express-validator"
import { prisma } from "../lib/prisma.js"

const validateUser = [
  body("username")
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage(
      "Username must be at least 3 characters and at most 255 characters long",
    )
    .custom(async (username) => {
      const isExisting = await prisma.user.findUnique({
        where: {
          username,
        },
      })
      if (isExisting) {
        throw new Error(`Username ${username} has already been taken`)
      }
      return true
    }),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be a at least 8 characters long")
    .custom((password, { req }) => {
      if (password !== req.body.confirmPassword) {
        throw new Error("Password fields do not match")
      }
      return true
    }),
]

export { validateUser }
