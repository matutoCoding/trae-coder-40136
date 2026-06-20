import { type Request, type Response } from 'express'
import { LaneService } from '../services/LaneService.js'
import type {
  ApiResponse,
  InspectionLane,
  InspectionItem,
  CreateLaneRequest,
  CreateItemRequest,
  LaneStatusItem
} from '../../shared/types.js'

export const LaneController = {
  async getLanes(req: Request, res: Response): Promise<void> {
    try {
      const lanes = LaneService.getAllLanes()
      res.json({ success: true, data: lanes } as ApiResponse<InspectionLane[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getLane(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const lane = LaneService.getLaneById(id)
      res.json({ success: true, data: lane } as ApiResponse<InspectionLane | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async createLane(req: Request, res: Response): Promise<void> {
    try {
      const { name, code, type, status } = req.body as CreateLaneRequest
      const lane = LaneService.createLane(name, code, type, status)
      res.json({ success: true, data: lane } as ApiResponse<InspectionLane>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async updateLane(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const { name, code, type, status } = req.body as CreateLaneRequest
      const lane = LaneService.updateLane(id, name, code, type, status!)
      res.json({ success: true, data: lane } as ApiResponse<InspectionLane | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async deleteLane(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const deleted = LaneService.deleteLane(id)
      res.json({ success: true, data: deleted } as ApiResponse<boolean>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getItems(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const lane = LaneService.getLaneById(id)
      res.json({ success: true, data: lane?.items || [] } as ApiResponse<InspectionItem[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async addItem(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const { name, code, duration } = req.body as CreateItemRequest
      const item = LaneService.addItem(id, name, code, duration)
      res.json({ success: true, data: item } as ApiResponse<InspectionItem>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async updateItem(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const { name, code, duration } = req.body as CreateItemRequest
      const item = LaneService.updateItem(id, name, code, duration)
      res.json({ success: true, data: item } as ApiResponse<InspectionItem | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async deleteItem(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const deleted = LaneService.deleteItem(id)
      res.json({ success: true, data: deleted } as ApiResponse<boolean>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getLaneStatus(req: Request, res: Response): Promise<void> {
    try {
      const status = LaneService.getLaneStatus()
      res.json({ success: true, data: status } as ApiResponse<LaneStatusItem[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  }
}
