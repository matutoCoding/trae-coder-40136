import { Router } from 'express'
import { SlotController } from '../controllers/SlotController.js'

const router = Router()

router.get('/', SlotController.getSlots)
router.post('/merge', SlotController.mergeSlots)
router.post('/split', SlotController.splitSlot)
router.post('/cancel', SlotController.cancelSlot)
router.get('/available', SlotController.getAvailable)

export default router
