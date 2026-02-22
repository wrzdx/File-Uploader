import session from "express-session"
import { PrismaSessionStore } from "@quixo3/prisma-session-store"
import { prisma } from "../lib/prisma.js"

const pgStore = new PrismaSessionStore(prisma, {
  checkPeriod: 2 * 60 * 1000,
  dbRecordIdIsSessionId: true,
  dbRecordIdFunction: undefined,
})

const authSession = session({
  store: pgStore,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 },
})

export default authSession
