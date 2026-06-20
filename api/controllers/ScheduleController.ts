import { type Request, type Response } from 'express'
import { SlotService } from '../services/SlotService.js'
import type { ApiResponse, AssignSlotRequest, TimeSlot } from '../../shared/types.js'

export const ScheduleController = {
  async getSchedule(req: Request, res: Response): Promise<void> {
    try {
      const { laneId, date } = req.query
      let schedule: TimeSlot[] = []

      if (laneId) {
        const queryDate = date ? new Date(date as string) : undefined
        schedule = SlotService.getSlotsByLane(laneId as string, queryDate)
      }

      res.json({ success: true, data: schedule } as ApiResponse<TimeSlot[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async assignSlots(req: Request, res: Response): Promise<void> {
    try {
      const { ticketId, laneId, itemIds, startTime } = req.body as AssignSlotRequest
      const slots = SlotService.assignSlots(ticketId, laneId, itemIds, new Date(startTime))
      res.json({ success: true, data: slots } as ApiResponse<TimeSlot[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  }
}
