require('dotenv').config()

const { promisify } = require('node:util')
const { randomBytes, scrypt: scryptCallback } = require('node:crypto')
const express = require('express')
const mongoose = require('mongoose')

const scrypt = promisify(scryptCallback)
const app = express()
const port = Number(process.env.PORT || 5000)
const mongoUri = process.env.MONGODB_URI

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
)

const User = mongoose.model('User', userSchema)

app.use(express.json({ limit: '10kb' }))

app.get('/api/health', (_request, response) => {
  response.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  })
})

app.post('/api/auth/register', async (request, response) => {
  const { name, email, password } = request.body || {}

  if (
    typeof name !== 'string' ||
    name.trim().length < 3 ||
    typeof email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof password !== 'string' ||
    password.length < 8
  ) {
    return response.status(400).json({
      message: 'Enter a name of at least 3 characters, a valid email, and a password of at least 8 characters.',
    })
  }

  try {
    const salt = randomBytes(16).toString('hex')
    const passwordHash = (await scrypt(password, salt, 64)).toString('hex')
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: `${salt}:${passwordHash}`,
    })

    return response.status(201).json({
      message: 'Registration successful.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    })
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: 'An account with this email already exists.' })
    }

    throw error
  }
})

app.use((error, _request, response, next) => {
  if (response.headersSent) {
    return next(error)
  }

  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500

  if (status === 500) {
    console.error('Request failed:', error)
  }

  return response.status(status).json({
    message: status === 500 ? 'An unexpected server error occurred.' : error.message,
  })
})

async function startServer() {
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set. Add it to Backend/.env before starting the server.')
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid port number.')
  }

  await mongoose.connect(mongoUri)
  app.listen(port, () => {
    console.log(`API server listening on http://localhost:${port}`)
  })
}

startServer().catch((error) => {
  console.error('Could not start the API server:', error.message)
  process.exitCode = 1
})
