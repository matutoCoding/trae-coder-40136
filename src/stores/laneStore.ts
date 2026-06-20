import { create } from 'zustand';
import type {
  InspectionLane,
  LaneStatusItem,
  CreateLaneRequest,
  CreateItemRequest,
} from '../types';
import { lanesApi } from '../api/lanes';

interface LaneState {
  lanes: InspectionLane[];
  laneStatus: LaneStatusItem[];
  loading: boolean;
  fetchLanes: () => Promise<void>;
  createLane: (data: CreateLaneRequest) => Promise<InspectionLane | null>;
  updateLane: (id: string, data: CreateLaneRequest) => Promise<boolean>;
  deleteLane: (id: string) => Promise<boolean>;
  addItem: (laneId: string, data: CreateItemRequest) => Promise<boolean>;
  updateItem: (id: string, data: CreateItemRequest) => Promise<boolean>;
  deleteItem: (id: string) => Promise<boolean>;
  fetchLaneStatus: () => Promise<void>;
}

export const useLaneStore = create<LaneState>((set) => ({
  lanes: [],
  laneStatus: [],
  loading: false,

  fetchLanes: async () => {
    set({ loading: true });
    const res = await lanesApi.getLanes();
    if (res.success && res.data) {
      set({ lanes: res.data });
    }
    set({ loading: false });
  },

  createLane: async (data) => {
    const res = await lanesApi.createLane(data);
    if (res.success && res.data) {
      set((state) => ({ lanes: [...state.lanes, res.data!] }));
      return res.data;
    }
    return null;
  },

  updateLane: async (id, data) => {
    const res = await lanesApi.updateLane(id, data);
    if (res.success && res.data) {
      set((state) => ({
        lanes: state.lanes.map((l) => (l.id === id ? res.data! : l)),
      }));
      return true;
    }
    return false;
  },

  deleteLane: async (id) => {
    const res = await lanesApi.deleteLane(id);
    if (res.success) {
      set((state) => ({
        lanes: state.lanes.filter((l) => l.id !== id),
      }));
      return true;
    }
    return false;
  },

  addItem: async (laneId, data) => {
    const res = await lanesApi.addItem(laneId, data);
    return res.success;
  },

  updateItem: async (id, data) => {
    const res = await lanesApi.updateItem(id, data);
    return res.success;
  },

  deleteItem: async (id) => {
    const res = await lanesApi.deleteItem(id);
    return res.success;
  },

  fetchLaneStatus: async () => {
    set({ loading: true });
    const res = await lanesApi.getLaneStatus();
    if (res.success && res.data) {
      set({ laneStatus: res.data });
    }
    set({ loading: false });
  },
}));
