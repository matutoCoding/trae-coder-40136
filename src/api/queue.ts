import type {
  QueueTicket,
  CreateTicketRequest,
  CompleteInspectionRequest,
  CompleteInspectionResult,
} from '../types';
import { api } from './client';

export const queueApi = {
  getQueue: () => api.get<QueueTicket[]>('/queue'),

  createTicket: (data: CreateTicketRequest) =>
    api.post<QueueTicket>('/queue/ticket', data),

  callNext: (laneId: string) =>
    api.post<QueueTicket>('/queue/call-next', { laneId }),

  recall: (ticketId: string) =>
    api.post<QueueTicket>(`/queue/recall/${ticketId}`),

  markMissed: (ticketId: string) =>
    api.post<QueueTicket>(`/queue/missed/${ticketId}`),

  complete: (data: CompleteInspectionRequest) =>
    api.post<CompleteInspectionResult>('/queue/complete', data),

  getProcessing: () => api.get<QueueTicket[]>('/queue/processing'),

  getCurrentCalling: () => api.get<QueueTicket[]>('/queue/current-calling'),
};
