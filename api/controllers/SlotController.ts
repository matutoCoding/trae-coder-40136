import { type Request, type Response } from 'express'
import { SlotService } from '../services/SlotService.js'
import type {
  ApiResponse,
  TimeSlot,
  MergeSlotsRequest,
  SplitSlotRequest,
  CancelSlotRequest,
  TimeSlotAvailable
} from '../../shared/types.js'

export const SlotController = {
  async getSlots(req: Request, res: Response): Promise<void> {
    try {
      const { laneId, ticketId, date } = req.query
      let slots: TimeSlot[] = []

      if (ticketId) {
        slots = SlotService.getSlotsByTicket(ticketId as string)
      } else if (laneId) {
        const queryDate = date ? new Date(date as string) : undefined
        slots = SlotService.getSlotsByLane(laneId as string, queryDate)
      }

      res.json({ success: true, data: slots } as ApiResponse<TimeSlot[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async mergeSlots(req: Request, res: Response): Promise<void> {
    try {
      const { slotIds } = req.body as MergeSlotsRequest
      const slot = SlotService.mergeSlots(slotIds)
      res.json({ success: true, data: slot } as ApiResponse<TimeSlot | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async splitSlot(req: Request, res: Response): Promise<void> {
    try {
      const { slotId } = req.body as SplitSlotRequest
      const slots = SlotService.splitSlot(slotId)
      res.json({ success: true, data: slots } as ApiResponse<TimeSlot[] | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async cancelSlot(req: Request, res: Response): Promise<void> {
    try {
      const { slotId, reason } = req.body as CancelSlotRequest
      const slot = SlotService.cancelSlot(slotId, reason)
      res.json({ success: true, data: slot } as ApiResponse<TimeSlot | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getAvailable(req: Request, res: Response): Promise<void> {
    try {
      const { laneId, date } = req.query
      if (!laneId || !date) {
        res.json({ success: false, error: 'laneId and date are required' } as ApiResponse<null>)
        return
      }
      const available = SlotService.getAvailableSlots(laneId as string, new Date(date as string))
      res.json({ success: true, data: available } as ApiResponse<TimeSlotAvailable[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  }
}
