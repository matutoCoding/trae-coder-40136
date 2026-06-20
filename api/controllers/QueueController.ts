import { type Request, type Response } from 'express'
import { QueueService } from '../services/QueueService.js'
import type {
  ApiResponse,
  CreateTicketRequest,
  CallNextRequest,
  CompleteInspectionRequest,
  QueueTicket,
  CompleteInspectionResult
} from '../../shared/types.js'

export const QueueController = {
  async getQueue(req: Request, res: Response): Promise<void> {
    try {
      const queue = QueueService.getQueue()
      res.json({ success: true, data: queue } as ApiResponse<QueueTicket[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async createTicket(req: Request, res: Response): Promise<void> {
    try {
      const { plateNumber, vehicleType, ownerName, phone } = req.body as CreateTicketRequest
      const ticket = QueueService.createTicket(plateNumber, vehicleType, ownerName, phone)
      res.json({ success: true, data: ticket } as ApiResponse<QueueTicket>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async callNext(req: Request, res: Response): Promise<void> {
    try {
      const { laneId } = req.body as CallNextRequest
      const ticket = QueueService.callNext(laneId)
      res.json({ success: true, data: ticket } as ApiResponse<QueueTicket | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async recall(req: Request, res: Response): Promise<void> {
    try {
      const { ticketId } = req.body as { ticketId: string }
      const ticket = QueueService.recall(ticketId)
      res.json({ success: true, data: ticket } as ApiResponse<QueueTicket | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async markMissed(req: Request, res: Response): Promise<void> {
    try {
      const { ticketId } = req.body as { ticketId: string }
      const ticket = QueueService.markMissed(ticketId)
      res.json({ success: true, data: ticket } as ApiResponse<QueueTicket | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async complete(req: Request, res: Response): Promise<void> {
    try {
      const { ticketId, result, inspector, notes } = req.body as CompleteInspectionRequest
      const resultData = QueueService.completeInspection(ticketId, result, inspector, notes)
      res.json({ success: true, data: resultData } as ApiResponse<CompleteInspectionResult>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getProcessing(req: Request, res: Response): Promise<void> {
    try {
      const tickets = QueueService.getProcessingTickets()
      res.json({ success: true, data: tickets } as ApiResponse<QueueTicket[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getCurrentCalling(req: Request, res: Response): Promise<void> {
    try {
      const ticket = QueueService.getCurrentCalling()
      res.json({ success: true, data: ticket } as ApiResponse<QueueTicket | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  }
}
