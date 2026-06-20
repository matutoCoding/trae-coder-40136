import { type Request, type Response } from 'express'
import { CertificateService } from '../services/CertificateService.js'
import type {
  ApiResponse,
  InspectionRecord,
  IssueCertificateRequest,
  CertificateValidationResult
} from '../../shared/types.js'

export const CertificateController = {
  async getRecords(req: Request, res: Response): Promise<void> {
    try {
      const { date } = req.query
      const queryDate = date ? new Date(date as string) : undefined
      const records = CertificateService.getRecords(queryDate)
      res.json({ success: true, data: records } as ApiResponse<InspectionRecord[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getRecord(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const record = CertificateService.getRecordById(id)
      res.json({ success: true, data: record } as ApiResponse<InspectionRecord | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getByVehicle(req: Request, res: Response): Promise<void> {
    try {
      const { plateNumber } = req.params
      const records = CertificateService.getRecordsByVehicle(plateNumber)
      res.json({ success: true, data: records } as ApiResponse<InspectionRecord[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async issueCertificate(req: Request, res: Response): Promise<void> {
    try {
      const { recordId, certificateNumber, notes } = req.body as IssueCertificateRequest
      const record = CertificateService.issueCertificate(recordId, certificateNumber, notes)
      res.json({ success: true, data: record } as ApiResponse<InspectionRecord | null>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getPending(req: Request, res: Response): Promise<void> {
    try {
      const records = CertificateService.getPendingCertificates()
      res.json({ success: true, data: records } as ApiResponse<InspectionRecord[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async getHistory(req: Request, res: Response): Promise<void> {
    try {
      const records = CertificateService.getCertificateHistory()
      res.json({ success: true, data: records } as ApiResponse<InspectionRecord[]>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  },

  async validateCertificate(req: Request, res: Response): Promise<void> {
    try {
      const { number } = req.params
      const result = CertificateService.validateCertificate(number)
      res.json({ success: true, data: result } as ApiResponse<CertificateValidationResult>)
    } catch (err) {
      res.json({ success: false, error: (err as Error).message } as ApiResponse<null>)
    }
  }
}
