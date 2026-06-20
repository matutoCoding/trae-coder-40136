import type {
  InspectionLane,
  InspectionItem,
  CreateLaneRequest,
  CreateItemRequest,
  LaneStatusItem,
} from '../types';
import { api } from './client';

export const lanesApi = {
  getLanes: () => api.get<InspectionLane[]>('/lanes'),

  getLane: (id: string) => api.get<InspectionLane>(`/lanes/${id}`),

  createLane: (data: CreateLaneRequest) =>
    api.post<InspectionLane>('/lanes', data),

  updateLane: (id: string, data: CreateLaneRequest) =>
    api.put<InspectionLane>(`/lanes/${id}`, data),

  deleteLane: (id: string) => api.delete<InspectionLane>(`/lanes/${id}`),

  getItems: (laneId: string) =>
    api.get<InspectionItem[]>(`/lanes/${laneId}/items`),

  addItem: (laneId: string, data: CreateItemRequest) =>
    api.post<InspectionItem>(`/lanes/${laneId}/items`, data),

  updateItem: (id: string, data: CreateItemRequest) =>
    api.put<InspectionItem>(`/lanes/items/${id}`, data),

  deleteItem: (id: string) => api.delete<InspectionItem>(`/lanes/items/${id}`),

  getLaneStatus: () => api.get<LaneStatusItem[]>('/lanes/status'),
};
