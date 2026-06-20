import { Router } from 'express'
import { StatsController } from '../controllers/StatsController.js'

const router = Router()

router.get('/', StatsController.getStats)
router.get('/daily', StatsController.getDailyStats)

export default router
