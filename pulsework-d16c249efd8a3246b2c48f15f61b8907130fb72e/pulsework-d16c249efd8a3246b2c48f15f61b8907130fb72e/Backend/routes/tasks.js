import { Router } from 'express'
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from '../controllers/taskController.js'
import { requireAuth } from '../middleware/auth.js'
import { taskUpload } from '../middleware/taskUpload.js'

const router = Router()

router.use(requireAuth)
router.get('/', listTasks)
router.post('/', taskUpload.array('attachments', 5), createTask)
router.get('/:id', getTask)
router.patch('/:id', updateTask)
router.delete('/:id', deleteTask)

export default router
