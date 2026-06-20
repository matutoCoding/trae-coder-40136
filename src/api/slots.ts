import type { TimeSlot, TimeSlotAvailable } from '../types';
import { api } from './client';

interface SlotParams {
  laneId?: string;
  ticketId?: string;
  date?: string;
}

export const slotsApi = {
  getSlots: (params?: SlotParams) => {
    const query = new URLSearchParams();
    if (params?.laneId) query.append('laneId', params.laneId);
    if (params?.ticketId) query.append('ticketId', params.ticketId);
    if (params?.date) query.append('date', params.date);
    const queryString = query.toString();
    return api.get<TimeSlot[]>(`/slots${queryString ? `?${queryString}` : ''}`);
  },

  mergeSlots: (slotIds: string[]) =>
    api.post<TimeSlot>('/slots/merge', { slotIds }),

  splitSlot: (slotId: string) =>
    api.post<TimeSlot[]>(`/slots/${slotId}/split`),

  cancelSlot: (slotId: string, reason?: string) =>
    api.post<TimeSlot>(`/slots/${slotId}/cancel`, { reason }),

  getAvailable: (laneId: string, date: string) =>
    api.get<TimeSlotAvailable[]>(`/slots/available/${laneId}?date=${date}`),
};
