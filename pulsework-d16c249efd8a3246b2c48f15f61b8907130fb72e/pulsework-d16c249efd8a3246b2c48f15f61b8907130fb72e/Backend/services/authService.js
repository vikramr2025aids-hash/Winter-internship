import crypto from 'node:crypto'
import { promisify } from 'node:util'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const scrypt = promisify(crypto.scrypt)
const tokenLifetimeSeconds = 60 * 60 * 24 * 7
const cookieName = 'pulsework_auth'
const allowedRoles = ['admin', 'member']
const bcryptPrefix = 'bcrypt-sha256$'

function authError(message, status = 401) {
  const error = new Error(message)
  error.status = status
  return error
}

function getJwtSecret() {
  const secret = process.env.AUTH_JWT_SECRET
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw authError('Authentication is not configured on the server.', 503)
  }
  return secret
}

function cookieOptions() {
  const configuredSameSite = (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase()
  const sameSite = ['lax', 'strict', 'none'].includes(configuredSameSite) ? configuredSameSite : 'lax'
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
      || process.env.COOKIE_SECURE === 'true'
      || sameSite === 'none',
    sameSite,
    path: '/',
  }
}

export async function hashPassword(password) {
  const digest = crypto.createHash('sha256').update(password, 'utf8').digest('hex')
  return `${bcryptPrefix}${await bcrypt.hash(digest, 12)}`
}

export function isBcryptPasswordHash(passwordHash) {
  return typeof passwordHash === 'string'
    && (passwordHash.startsWith(bcryptPrefix) || /^\$2[aby]\$/.test(passwordHash))
}

export async function verifyPassword(password, passwordHash) {
  if (typeof passwordHash !== 'string') return false
  if (passwordHash.startsWith(bcryptPrefix)) {
    const digest = crypto.createHash('sha256').update(password, 'utf8').digest('hex')
    return bcrypt.compare(digest, passwordHash.slice(bcryptPrefix.length))
  }
  if (isBcryptPasswordHash(passwordHash)) {
    return bcrypt.compare(password, passwordHash)
  }

  const [algorithm, saltHex, keyHex] = passwordHash.split('$')
  if (algorithm !== 'scrypt' || !/^[\da-f]{32}$/i.test(saltHex || '') || !/^[\da-f]{128}$/i.test(keyHex || '')) {
    return false
  }

  const expectedKey = Buffer.from(keyHex, 'hex')
  const actualKey = await scrypt(password, Buffer.from(saltHex, 'hex'), expectedKey.length)
  return crypto.timingSafeEqual(expectedKey, actualKey)
}

export function createAuthToken(user) {
  return jwt.sign(
    { role: user.role },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      expiresIn: tokenLifetimeSeconds,
      issuer: 'pulseworks',
      subject: String(user._id),
    },
  )
}

function verifyAuthToken(token) {
  if (typeof token !== 'string') {
    throw authError('Authentication is required.')
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
      issuer: 'pulseworks',
    })
    if (
      typeof payload !== 'object'
      || typeof payload.sub !== 'string'
      || !/^[\da-f]{24}$/i.test(payload.sub)
      || !allowedRoles.includes(payload.role)
      || !Number.isInteger(payload.exp)
    ) {
      throw new Error('Invalid token')
    }
    return payload
  } catch (error) {
    if (error.status === 503) throw error
    throw authError('Authentication is required.')
  }
}

export function readAuthUser(req) {
  const token = req.cookies?.[cookieName]
  return verifyAuthToken(token)
}

export function setAuthCookie(res, user) {
  res.cookie(cookieName, createAuthToken(user), {
    ...cookieOptions(),
    maxAge: tokenLifetimeSeconds * 1000,
  })
}

export function clearAuthCookie(res) {
  res.clearCookie(cookieName, cookieOptions())
}

export function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  }
}
