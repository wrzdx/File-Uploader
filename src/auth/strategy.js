import bcrypt from "bcryptjs"
import { Strategy as LocalStrategy } from "passport-local"
import { prisma } from "../lib/prisma.js"

const verifyCallback = async (username, password, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: { username },
    })
    if (!user) {
      return done(null, false, { message: "Incorrect username" })
    }

    const match = await bcrypt.compare(password, user.password)

    if (!match) {
      return done(null, false, { message: "Incorrect password" })
    }

    return done(null, user)
  } catch (err) {
    return done(err)
  }
}

const localStrategy = new LocalStrategy(
  { usernameField: "username", passwordField: "password" },
  verifyCallback,
)

export default localStrategy
