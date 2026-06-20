import { type Request, type Response } from 'express'
import { StatsService } from '../services/StatsService.js'
import type { ApiResponse, StatsData, DailyStats } from '../../shared/types.js'

export const StatsController = {
  async getStats(req: Request, res: Response): Promise<void> {
    try {
      const today = StatsService.getTodayStats()
      const lanes = StatsService.getLaneStats()
      const weekly = StatsService.getWeeklyStats()

      const data: StatsData = {
        today,
        lanes,
        weekly
      }

      res.json({ success: true, data } as ApiResponse<StatsData>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getDailyStats(req: Request, res: Response): Promise<void> {
    try {
      const weekly = StatsService.getWeeklyStats()
      res.json({ success: true, data: weekly } as ApiResponse<DailyStats[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  }
}
