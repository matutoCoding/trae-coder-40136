import type { StatsData, DailyStats } from '../types';
import { api } from './client';

export const statsApi = {
  getStats: () => api.get<StatsData>('/stats'),

  getDailyStats: () => api.get<DailyStats[]>('/stats/daily'),
};
