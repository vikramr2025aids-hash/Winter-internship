import Task from '../models/Task.js'
import { deleteTaskImages, uploadTaskImage } from '../config/cloudinary.js'
import {
  readObjectBody,
  requireStringFields,
  validateId,
} from '../middleware/request.js'

const fields = ['title', 'description', 'priority', 'dueDate', 'assignee', 'completed']
const stringFields = ['title', 'description', 'priority', 'dueDate', 'assignee']

async function uploadTaskImages(files) {
  const assets = []
  try {
    for (const file of files) {
      assets.push(await uploadTaskImage(file))
    }
  } catch (error) {
    await deleteTaskImages(assets)
    throw error
  }
  return assets
}

function readTaskBody(body, requiredFields = []) {
  const data = readObjectBody(body, fields, requiredFields)
  requireStringFields(data, stringFields)

  if ('dueDate' in data && data.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(data.dueDate)) {
    const error = new Error('dueDate must use the YYYY-MM-DD format.')
    error.status = 400
    throw error
  }

  return data
}

function taskAccessFilter(user) {
  return user.role === 'admin' ? {} : { user: user._id }
}

export async function listTasks(req, res) {
  const tasks = await Task.find(taskAccessFilter(req.user)).sort({ createdAt: -1 }).lean()
  res.json({ data: tasks })
}

export async function createTask(req, res) {
  const taskData = readTaskBody(req.body, ['title'])
  const assets = await uploadTaskImages(req.files || [])
  try {
    const task = await Task.create({
      ...taskData,
      user: req.user._id,
      attachments: assets.map(({ url }) => url),
    })
    res.status(201).json({ data: task })
  } catch (error) {
    await deleteTaskImages(assets)
    throw error
  }
}

export async function getTask(req, res) {
  validateId(req.params.id)
  const task = await Task.findOne({ _id: req.params.id, ...taskAccessFilter(req.user) }).lean()
  if (!task) {
    const error = new Error('Task not found.')
    error.status = 404
    throw error
  }
  res.json({ data: task })
}

export async function updateTask(req, res) {
  validateId(req.params.id)
  const data = readTaskBody(req.body)
  if (Object.keys(data).length === 0) {
    const error = new Error('Provide at least one task field to update.')
    error.status = 400
    throw error
  }

  const task = await Task.findOneAndUpdate({ _id: req.params.id, ...taskAccessFilter(req.user) }, data, {
    new: true,
    runValidators: true,
    context: 'query',
  }).lean()
  if (!task) {
    const error = new Error('Task not found.')
    error.status = 404
    throw error
  }
  res.json({ data: task })
}

export async function deleteTask(req, res) {
  validateId(req.params.id)
  const task = await Task.findOneAndDelete({ _id: req.params.id, ...taskAccessFilter(req.user) })
  if (!task) {
    const error = new Error('Task not found.')
    error.status = 404
    throw error
  }
  res.status(204).end()
}
