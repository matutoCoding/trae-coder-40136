import { Router } from 'express'
import { ScheduleController } from '../controllers/ScheduleController.js'

const router = Router()

router.get('/', ScheduleController.getSchedule)
router.post('/assign', ScheduleController.assignSlots)

export default router
