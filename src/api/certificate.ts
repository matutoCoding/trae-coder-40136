import type {
  InspectionRecord,
  IssueCertificateRequest,
  CertificateValidationResult,
} from '../types';
import { api } from './client';

interface RecordParams {
  date?: string;
}

export const certificateApi = {
  getRecords: (params?: RecordParams) => {
    const query = params?.date ? `?date=${params.date}` : '';
    return api.get<InspectionRecord[]>(`/certificate${query}`);
  },

  getRecord: (id: string) => api.get<InspectionRecord>(`/certificate/${id}`),

  getByVehicle: (plateNumber: string) =>
    api.get<InspectionRecord[]>(`/certificate/vehicle/${plateNumber}`),

  issueCertificate: (data: IssueCertificateRequest) =>
    api.post<InspectionRecord>('/certificate/issue', data),

  getPending: () => api.get<InspectionRecord[]>('/certificate/pending'),

  getHistory: () => api.get<InspectionRecord[]>('/certificate/history'),

  validateCertificate: (number: string) =>
    api.get<CertificateValidationResult>(`/certificate/validate/${number}`),
};
