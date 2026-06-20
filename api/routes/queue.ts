import { Router } from 'express'
import { QueueController } from '../controllers/QueueController.js'

const router = Router()

router.get('/', QueueController.getQueue)
router.post('/ticket', QueueController.createTicket)
router.post('/call', QueueController.callNext)
router.post('/recall', QueueController.recall)
router.post('/missed', QueueController.markMissed)
router.post('/complete', QueueController.complete)
router.get('/processing', QueueController.getProcessing)
router.get('/calling', QueueController.getCurrentCalling)

export default router
