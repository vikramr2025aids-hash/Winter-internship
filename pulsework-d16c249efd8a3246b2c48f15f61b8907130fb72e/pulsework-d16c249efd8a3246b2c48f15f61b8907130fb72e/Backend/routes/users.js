import { Router } from 'express'
import {
  deleteUser,
  getUser,
  listUsers,
  updateUser,
} from '../controllers/userController.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

router.use(requireAuth, requireRole('admin'))
router.get('/', listUsers)
router.get('/:id', getUser)
router.patch('/:id', updateUser)
router.delete('/:id', deleteUser)

export default router
