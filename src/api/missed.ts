import type { QueueTicket, MissedStats } from '../types';
import { api } from './client';

export const missedApi = {
  getMissed: () => api.get<QueueTicket[]>('/missed'),

  requeue: (id: string) => api.post<QueueTicket>(`/missed/${id}/requeue`),

  voidTicket: (id: string) => api.post<QueueTicket>(`/missed/${id}/void`),

  getStats: () => api.get<MissedStats>('/missed/stats'),
};
