import { create } from 'zustand';
import type { TimeSlot, TimeSlotAvailable } from '../types';
import { slotsApi } from '../api/slots';

interface SlotParams {
  laneId?: string;
  ticketId?: string;
  date?: string;
}

interface SlotState {
  slots: TimeSlot[];
  availableSlots: TimeSlotAvailable[];
  loading: boolean;
  fetchSlots: (params?: SlotParams) => Promise<void>;
  mergeSlots: (slotIds: string[]) => Promise<boolean>;
  splitSlot: (slotId: string) => Promise<boolean>;
  cancelSlot: (slotId: string, reason?: string) => Promise<boolean>;
  fetchAvailable: (laneId: string, date: string) => Promise<void>;
}

export const useSlotStore = create<SlotState>((set) => ({
  slots: [],
  availableSlots: [],
  loading: false,

  fetchSlots: async (params) => {
    set({ loading: true });
    const res = await slotsApi.getSlots(params);
    if (res.success && res.data) {
      set({ slots: res.data });
    }
    set({ loading: false });
  },

  mergeSlots: async (slotIds) => {
    const res = await slotsApi.mergeSlots(slotIds);
    return res.success;
  },

  splitSlot: async (slotId) => {
    const res = await slotsApi.splitSlot(slotId);
    return res.success;
  },

  cancelSlot: async (slotId, reason) => {
    const res = await slotsApi.cancelSlot(slotId, reason);
    if (res.success) {
      set((state) => ({
        slots: state.slots.filter((s) => s.id !== slotId),
      }));
      return true;
    }
    return false;
  },

  fetchAvailable: async (laneId, date) => {
    set({ loading: true });
    const res = await slotsApi.getAvailable(laneId, date);
    if (res.success && res.data) {
      set({ availableSlots: res.data });
    }
    set({ loading: false });
  },
}));
