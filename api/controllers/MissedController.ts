import { type Request, type Response } from 'express'
import { MissedService } from '../services/MissedService.js'
import type { ApiResponse, QueueTicket, MissedStats } from '../../shared/types.js'

export const MissedController = {
  async getMissed(req: Request, res: Response): Promise<void> {
    try {
      const tickets = MissedService.getMissedTickets()
      res.json({ success: true, data: tickets } as ApiResponse<QueueTicket[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async requeue(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const ticket = MissedService.requeueToEnd(id)
      res.json({ success: true, data: ticket } as ApiResponse<QueueTicket | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async voidTicket(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const ticket = MissedService.voidMissedTicket(id)
      res.json({ success: true, data: ticket } as ApiResponse<QueueTicket | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getStats(req: Request, res: Response): Promise<void> {
    try {
      const stats = MissedService.getMissedStats()
      res.json({ success: true, data: stats } as ApiResponse<MissedStats>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  }
}
