import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { HttpError } from "./middleware/errors.js";

const scrypt = promisify(scryptCallback);
const tokenCookieName = "pulseworks_token";
const tokenLifetimeSeconds = 6 * 60 * 60;
const passwordKeyLength = 64;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new HttpError(500, "Authentication is not configured");
  }
  return secret;
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, passwordKeyLength);
  return `scrypt$${salt.toString("base64url")}$${Buffer.from(hash).toString("base64url")}`;
}

export async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string") return false;
  const [algorithm, saltValue, hashValue, ...extra] = storedHash.split("$");
  if (algorithm !== "scrypt" || !saltValue || !hashValue || extra.length) return false;

  const salt = Buffer.from(saltValue, "base64url");
  const expectedHash = Buffer.from(hashValue, "base64url");
  if (salt.length !== 16 || expectedHash.length !== passwordKeyLength) return false;

  const actualHash = Buffer.from(await scrypt(password, salt, passwordKeyLength));
  return timingSafeEqual(actualHash, expectedHash);
}

export function createAuthToken(userId) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    sub: String(userId),
    iat: now,
    exp: now + tokenLifetimeSeconds,
  })).toString("base64url");
  const unsignedToken = `${header}.${payload}`;
  const signature = createHmac("sha256", getJwtSecret()).update(unsignedToken).digest("base64url");
  return `${unsignedToken}.${signature}`;
}

export function verifyAuthToken(token) {
  const segments = token.split(".");
  if (segments.length !== 3) throw new HttpError(401, "Authentication required");

  const [headerValue, payloadValue, signatureValue] = segments;
  const expectedSignature = createHmac("sha256", getJwtSecret())
    .update(`${headerValue}.${payloadValue}`)
    .digest();
  const receivedSignature = Buffer.from(signatureValue, "base64url");
  if (
    receivedSignature.length !== expectedSignature.length
    || !timingSafeEqual(receivedSignature, expectedSignature)
  ) {
    throw new HttpError(401, "Authentication required");
  }

  try {
    const header = JSON.parse(Buffer.from(headerValue, "base64url").toString("utf8"));
    const payload = JSON.parse(Buffer.from(payloadValue, "base64url").toString("utf8"));
    if (
      header.alg !== "HS256"
      || typeof payload.sub !== "string"
      || !/^[a-f\d]{24}$/i.test(payload.sub)
      || !Number.isInteger(payload.exp)
      || payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new Error("Invalid token claims");
    }
    return { userId: payload.sub };
  } catch {
    throw new HttpError(401, "Authentication required");
  }
}

export function setAuthCookie(res, token) {
  const attributes = [
    `${tokenCookieName}=${token}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${tokenLifetimeSeconds}`,
  ];
  if (process.env.NODE_ENV === "production") attributes.push("Secure");
  res.setHeader("Set-Cookie", attributes.join("; "));
}

export function clearAuthCookie(res) {
  const attributes = [`${tokenCookieName}=`, "HttpOnly", "SameSite=Lax", "Path=/", "Max-Age=0"];
  if (process.env.NODE_ENV === "production") attributes.push("Secure");
  res.setHeader("Set-Cookie", attributes.join("; "));
}

export { tokenCookieName };
