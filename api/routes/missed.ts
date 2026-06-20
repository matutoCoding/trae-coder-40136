import { Router } from 'express'
import { MissedController } from '../controllers/MissedController.js'

const router = Router()

router.get('/', MissedController.getMissed)
router.post('/:id/requeue', MissedController.requeue)
router.post('/:id/void', MissedController.voidTicket)
router.get('/stats', MissedController.getStats)

export default router
