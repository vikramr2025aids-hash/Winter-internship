import User from '../models/User.js'
import { publicUser } from '../services/authService.js'
import {
  readObjectBody,
  requireStringFields,
  validateId,
} from '../middleware/request.js'

const fields = ['name', 'email', 'role']

function readUserBody(body, requiredFields = []) {
  const data = readObjectBody(body, fields, requiredFields)
  requireStringFields(data, fields)
  if ('email' in data) {
    data.email = data.email.toLowerCase()
  }
  if ('role' in data && !['admin', 'member'].includes(data.role)) {
    const error = new Error('role must be admin or member.')
    error.status = 400
    throw error
  }
  return data
}

export async function listUsers(req, res) {
  const users = await User.find().select('_id name email role createdAt').sort({ createdAt: -1 }).lean()
  res.json({ data: users.map(publicUser) })
}

export async function getUser(req, res) {
  validateId(req.params.id)
  const user = await User.findById(req.params.id).select('_id name email role').lean()
  if (!user) {
    const error = new Error('User not found.')
    error.status = 404
    throw error
  }
  res.json({ data: publicUser(user) })
}

export async function updateUser(req, res) {
  validateId(req.params.id)
  const data = readUserBody(req.body)
  if (Object.keys(data).length === 0) {
    const error = new Error('Provide at least one user field to update.')
    error.status = 400
    throw error
  }
  if (req.params.id === String(req.user._id) && data.role && data.role !== req.user.role) {
    const error = new Error('You cannot change your own role.')
    error.status = 400
    throw error
  }

  if (data.role === 'member') {
    const target = await User.findById(req.params.id).select('role').lean()
    if (target?.role === 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) {
      const error = new Error('The last administrator cannot be demoted.')
      error.status = 400
      throw error
    }
  }

  const user = await User.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
    context: 'query',
  }).select('_id name email role').lean()
  if (!user) {
    const error = new Error('User not found.')
    error.status = 404
    throw error
  }
  res.json({ data: publicUser(user) })
}

export async function deleteUser(req, res) {
  validateId(req.params.id)
  const target = await User.findById(req.params.id).select('role').lean()
  if (target?.role === 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) {
    const error = new Error('The last administrator cannot be deleted.')
    error.status = 400
    throw error
  }
  const user = await User.findByIdAndDelete(req.params.id)
  if (!user) {
    const error = new Error('User not found.')
    error.status = 404
    throw error
  }
  res.status(204).end()
}
