import { create } from 'zustand';
import type { QueueTicket, MissedStats } from '../types';
import { missedApi } from '../api/missed';

interface MissedState {
  missedTickets: QueueTicket[];
  stats: MissedStats | null;
  loading: boolean;
  fetchMissed: () => Promise<void>;
  requeue: (id: string) => Promise<boolean>;
  voidTicket: (id: string) => Promise<boolean>;
  fetchStats: () => Promise<void>;
}

export const useMissedStore = create<MissedState>((set) => ({
  missedTickets: [],
  stats: null,
  loading: false,

  fetchMissed: async () => {
    set({ loading: true });
    const res = await missedApi.getMissed();
    if (res.success && res.data) {
      set({ missedTickets: res.data });
    }
    set({ loading: false });
  },

  requeue: async (id) => {
    const res = await missedApi.requeue(id);
    if (res.success) {
      set((state) => ({
        missedTickets: state.missedTickets.filter((t) => t.id !== id),
      }));
      return true;
    }
    return false;
  },

  voidTicket: async (id) => {
    const res = await missedApi.voidTicket(id);
    if (res.success) {
      set((state) => ({
        missedTickets: state.missedTickets.filter((t) => t.id !== id),
      }));
      return true;
    }
    return false;
  },

  fetchStats: async () => {
    set({ loading: true });
    const res = await missedApi.getStats();
    if (res.success && res.data) {
      set({ stats: res.data });
    }
    set({ loading: false });
  },
}));
