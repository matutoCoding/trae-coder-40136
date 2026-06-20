/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/auth.js'
import queueRoutes from './routes/queue.js'
import missedRoutes from './routes/missed.js'
import lanesRoutes from './routes/lanes.js'
import scheduleRoutes from './routes/schedule.js'
import slotsRoutes from './routes/slots.js'
import certificateRoutes from './routes/certificate.js'
import statsRoutes from './routes/stats.js'

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/queue', queueRoutes)
app.use('/api/missed', missedRoutes)
app.use('/api/lanes', lanesRoutes)
app.use('/api/schedule', scheduleRoutes)
app.use('/api/slots', slotsRoutes)
app.use('/api/certificate', certificateRoutes)
app.use('/api/stats', statsRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
