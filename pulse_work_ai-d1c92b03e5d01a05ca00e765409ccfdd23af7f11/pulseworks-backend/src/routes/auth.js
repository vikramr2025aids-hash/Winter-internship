import { Router } from "express";
import User from "../models/User.js";
import { HttpError } from "../middleware/errors.js";
import { getSafeUser, requireAuth } from "../middleware/auth.js";
import {
  clearAuthCookie,
  createAuthToken,
  hashPassword,
  setAuthCookie,
  verifyPassword,
} from "../auth.js";
import { loginSchema, registerSchema } from "../validation.js";

const router = Router();

router.post("/register", async (req, res) => {
  const input = registerSchema.parse(req.body);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash: await hashPassword(input.password),
    initials: input.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
    role: "member",
  });
  setAuthCookie(res, createAuthToken(user._id));
  res.status(201).json({ data: getSafeUser(user) });
});

router.post("/login", async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  if (!user?.passwordHash || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new HttpError(401, "Invalid email or password");
  }
  setAuthCookie(res, createAuthToken(user._id));
  res.json({ data: getSafeUser(user) });
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ data: getSafeUser(req.user) });
});

export default router;
