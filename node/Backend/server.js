require('dotenv').config()

const { promisify } = require('node:util')
const { randomBytes, scrypt: scryptCallback } = require('node:crypto')
const express = require('express')
const mongoose = require('mongoose')
const helmet = require('helmet')
const cors = require('cors')
const User = require('./models/User')
const Task = require('./models/Task')

const scrypt = promisify(scryptCallback)
const app = express()
const port = Number(process.env.PORT || 5000)
const mongoUri = process.env.MONGODB_URI

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#x27;')

const asText = (value) => typeof value === 'string' ? escapeHtml(value.trim()) : undefined

const httpError = (status, message) => Object.assign(new Error(message), { status })

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(httpError(403, 'Origin is not allowed by CORS policy'))
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json({ limit: '10kb' }))

app.get('/api/health', (_request, response) => {
  response.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  })
})

// Users
app.get('/api/users', async (_request, response) => {
  const users = await User.find().select('-passwordHash').sort({ createdAt: -1 })
  response.json({ users })
})

app.get('/api/users/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) throw httpError(400, 'Invalid user id')
  const user = await User.findById(request.params.id).select('-passwordHash')
  if (!user) throw httpError(404, 'User not found')
  response.json({ user })
})

app.post('/api/users', async (request, response) => {
  const name = asText(request.body?.name)
  const email = asText(request.body?.email)
  const password = request.body?.password

  if (!name || name.length < 3) throw httpError(400, 'Name must contain at least 3 characters')
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, 'A valid email is required')
  if (typeof password !== 'string' || password.length < 8) throw httpError(400, 'Password must contain at least 8 characters')

  const salt = randomBytes(16).toString('hex')
  const passwordHash = (await scrypt(password, salt, 64)).toString('hex')

  try {
    const user = await User.create({ name, email: email.toLowerCase(), passwordHash: `${salt}:${passwordHash}` })
    const safeUser = await User.findById(user._id).select('-passwordHash')
    response.status(201).json({ user: safeUser })
  } catch (error) {
    if (error.code === 11000) throw httpError(409, 'An account with this email already exists')
    throw error
  }
})

app.patch('/api/users/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) throw httpError(400, 'Invalid user id')

  const updates = {}
  if (request.body?.name !== undefined) {
    updates.name = asText(request.body.name)
    if (!updates.name || updates.name.length < 3) throw httpError(400, 'Name must contain at least 3 characters')
  }
  if (request.body?.email !== undefined) {
    updates.email = asText(request.body.email)?.toLowerCase()
    if (!updates.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) throw httpError(400, 'A valid email is required')
  }

  const user = await User.findByIdAndUpdate(request.params.id, updates, {
    new: true,
    runValidators: true,
    select: '-passwordHash',
  })
  if (!user) throw httpError(404, 'User not found')
  response.json({ user })
})

app.delete('/api/users/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) throw httpError(400, 'Invalid user id')
  const user = await User.findByIdAndDelete(request.params.id)
  if (!user) throw httpError(404, 'User not found')
  await Task.updateMany({ assignedTo: user._id }, { $set: { assignedTo: null } })
  response.status(204).send()
})

// Tasks
app.get('/api/tasks', async (request, response) => {
  const filter = {}
  if (request.query.status) {
    if (!['todo', 'in-progress', 'done'].includes(request.query.status)) throw httpError(400, 'Invalid task status')
    filter.status = request.query.status
  }
  if (request.query.assignedTo) {
    if (!mongoose.isValidObjectId(request.query.assignedTo)) throw httpError(400, 'Invalid assignee id')
    filter.assignedTo = request.query.assignedTo
  }
  const tasks = await Task.find(filter).populate('assignedTo', 'name email').sort({ createdAt: -1 })
  response.json({ tasks })
})

app.get('/api/tasks/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) throw httpError(400, 'Invalid task id')
  const task = await Task.findById(request.params.id).populate('assignedTo', 'name email')
  if (!task) throw httpError(404, 'Task not found')
  response.json({ task })
})

app.post('/api/tasks', async (request, response) => {
  const title = asText(request.body?.title)
  if (!title) throw httpError(400, 'Task title is required')

  const taskData = {
    title,
    description: asText(request.body?.description) ?? '',
  }
  if (request.body?.status !== undefined) taskData.status = request.body.status
  if (request.body?.priority !== undefined) taskData.priority = request.body.priority
  if (request.body?.assignedTo !== undefined) {
    if (request.body.assignedTo !== null && !mongoose.isValidObjectId(request.body.assignedTo)) {
      throw httpError(400, 'Invalid assignee id')
    }
    if (request.body.assignedTo !== null) {
      const assignee = await User.exists({ _id: request.body.assignedTo })
      if (!assignee) throw httpError(404, 'Assigned user not found')
    }
    taskData.assignedTo = request.body.assignedTo
  }

  const task = await Task.create(taskData)
  await task.populate('assignedTo', 'name email')
  response.status(201).json({ task })
})

app.patch('/api/tasks/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) throw httpError(400, 'Invalid task id')

  const updates = {}
  if (request.body?.title !== undefined) {
    updates.title = asText(request.body.title)
    if (!updates.title) throw httpError(400, 'Task title is required')
  }
  if (request.body?.description !== undefined) updates.description = asText(request.body.description) ?? ''
  if (request.body?.status !== undefined) updates.status = request.body.status
  if (request.body?.priority !== undefined) updates.priority = request.body.priority
  if (request.body?.assignedTo !== undefined) {
    if (request.body.assignedTo !== null) {
      if (!mongoose.isValidObjectId(request.body.assignedTo)) throw httpError(400, 'Invalid assignee id')
      if (!(await User.exists({ _id: request.body.assignedTo }))) throw httpError(404, 'Assigned user not found')
    }
    updates.assignedTo = request.body.assignedTo
  }

  const task = await Task.findByIdAndUpdate(request.params.id, updates, {
    new: true,
    runValidators: true,
  }).populate('assignedTo', 'name email')
  if (!task) throw httpError(404, 'Task not found')
  response.json({ task })
})

app.delete('/api/tasks/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) throw httpError(400, 'Invalid task id')
  const task = await Task.findByIdAndDelete(request.params.id)
  if (!task) throw httpError(404, 'Task not found')
  response.status(204).send()
})

app.use((_request, _response, next) => next(httpError(404, 'Route not found')))

app.use((error, _request, response, next) => {
  if (response.headersSent) return next(error)

  let status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600
    ? error.status
    : 500

  if (error.name === 'ValidationError') status = 400
  if (error.name === 'CastError') status = 400
  if (error.code === 11000) status = 409

  if (status >= 500) console.error('Request failed:', error)

  return response.status(status).json({
    error: {
      message: status >= 500 ? 'An unexpected server error occurred.' : error.message,
      status,
    },
  })
})

async function startServer() {
  if (!mongoUri) throw new Error('MONGODB_URI is not set. Add it to Backend/.env before starting the server.')
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid port number')

  await mongoose.connect(mongoUri)
  app.listen(port, () => {
    console.log(`PulseWorks API listening on http://localhost:${port}`)
  })
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Could not start the API server:', error.message)
    process.exitCode = 1
  })
}

module.exports = app
