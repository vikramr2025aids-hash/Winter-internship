import User from "../models/User.js";
import { HttpError } from "./errors.js";
import { tokenCookieName, verifyAuthToken } from "../auth.js";

function getCookieValue(header, name) {
  const cookie = header?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie?.slice(name.length + 1);
}

export async function requireAuth(req, _res, next) {
  const token = getCookieValue(req.headers.cookie, tokenCookieName);
  if (!token) throw new HttpError(401, "Authentication required");

  const { userId } = verifyAuthToken(token);
  const user = await User.findById(userId).lean();
  if (!user) throw new HttpError(401, "Authentication required");
  req.user = user;
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new HttpError(403, "You do not have permission to perform this action");
    }
    next();
  };
}

export function requireAdmin(req, res, next) {
  return requireRole("admin")(req, res, next);
}

export function getSafeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    initials: user.initials,
    color: user.color,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
