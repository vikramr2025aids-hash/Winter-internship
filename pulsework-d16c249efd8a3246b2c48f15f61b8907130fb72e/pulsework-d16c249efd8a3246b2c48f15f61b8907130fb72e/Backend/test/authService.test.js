import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { promisify } from 'node:util'
import test from 'node:test'
import jwt from 'jsonwebtoken'
import {
  clearAuthCookie,
  hashPassword,
  isBcryptPasswordHash,
  readAuthUser,
  setAuthCookie,
  verifyPassword,
} from '../services/authService.js'

const scrypt = promisify(crypto.scrypt)
const secret = 'pulsework-test-secret-with-at-least-thirty-two-bytes'
const user = { _id: '0123456789abcdef01234567', role: 'member' }
process.env.AUTH_JWT_SECRET = secret

test('bcrypt password hashes support long passwords and reject mismatches', async () => {
  const password = 'p'.repeat(100)
  const passwordHash = await hashPassword(password)

  assert.equal(isBcryptPasswordHash(passwordHash), true)
  assert.equal(await verifyPassword(password, passwordHash), true)
  assert.equal(await verifyPassword(`${password}x`, passwordHash), false)
})

test('existing scrypt password hashes remain verifiable for migration', async () => {
  const password = 'existing member password'
  const salt = crypto.randomBytes(16)
  const key = await scrypt(password, salt, 64)
  const passwordHash = `scrypt$${salt.toString('hex')}$${key.toString('hex')}`

  assert.equal(isBcryptPasswordHash(passwordHash), false)
  assert.equal(await verifyPassword(password, passwordHash), true)
  assert.equal(await verifyPassword('incorrect password', passwordHash), false)
})

test('JWT cookies are HttpOnly and yield a verified account', () => {
  let writtenCookie
  const response = {
    cookie(name, value, options) {
      writtenCookie = { name, value, options }
    },
    clearCookie(name, options) {
      writtenCookie = { name, options, cleared: true }
    },
  }

  setAuthCookie(response, user)
  assert.equal(writtenCookie.name, 'pulsework_auth')
  assert.equal(writtenCookie.options.httpOnly, true)
  assert.equal(writtenCookie.options.sameSite, 'lax')
  assert.deepEqual(readAuthUser({ cookies: { pulsework_auth: writtenCookie.value } }).sub, user._id)

  clearAuthCookie(response)
  assert.equal(writtenCookie.cleared, true)
  assert.equal(writtenCookie.options.httpOnly, true)
})

test('invalid or expired JWTs are rejected', () => {
  const expiredToken = jwt.sign(
    { role: user.role },
    secret,
    { algorithm: 'HS256', expiresIn: -1, issuer: 'pulseworks', subject: user._id },
  )

  assert.throws(() => readAuthUser({ cookies: { pulsework_auth: 'invalid' } }), { status: 401 })
  assert.throws(() => readAuthUser({ cookies: { pulsework_auth: expiredToken } }), { status: 401 })
})
