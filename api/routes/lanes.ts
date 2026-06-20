import { Router } from 'express'
import { LaneController } from '../controllers/LaneController.js'

const router = Router()

router.get('/', LaneController.getLanes)
router.get('/status', LaneController.getLaneStatus)
router.get('/:id', LaneController.getLane)
router.post('/', LaneController.createLane)
router.put('/:id', LaneController.updateLane)
router.delete('/:id', LaneController.deleteLane)
router.get('/:id/items', LaneController.getItems)
router.post('/:id/items', LaneController.addItem)
router.put('/items/:id', LaneController.updateItem)
router.delete('/items/:id', LaneController.deleteItem)

export default router
