import type { TimeSlot, AssignSlotRequest } from '../types';
import { api } from './client';

interface ScheduleParams {
  laneId?: string;
  date?: string;
}

export const scheduleApi = {
  getSchedule: (params?: ScheduleParams) => {
    const query = new URLSearchParams();
    if (params?.laneId) query.append('laneId', params.laneId);
    if (params?.date) query.append('date', params.date);
    const queryString = query.toString();
    return api.get<TimeSlot[]>(`/schedule${queryString ? `?${queryString}` : ''}`);
  },

  assignSlots: (data: AssignSlotRequest) =>
    api.post<TimeSlot[]>('/schedule/assign', data),
};
