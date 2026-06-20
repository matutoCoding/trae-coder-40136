import { create } from 'zustand';
import type {
  QueueTicket,
  CreateTicketRequest,
  CompleteInspectionRequest,
} from '../types';
import { queueApi } from '../api/queue';

interface QueueState {
  tickets: QueueTicket[];
  currentCalling: QueueTicket[];
  processingTickets: QueueTicket[];
  loading: boolean;
  fetchQueue: () => Promise<void>;
  createTicket: (data: CreateTicketRequest) => Promise<QueueTicket | null>;
  callNext: (laneId: string) => Promise<QueueTicket | null>;
  recall: (ticketId: string) => Promise<QueueTicket | null>;
  markMissed: (ticketId: string) => Promise<QueueTicket | null>;
  complete: (data: CompleteInspectionRequest) => Promise<boolean>;
  fetchProcessing: () => Promise<void>;
  fetchCurrentCalling: () => Promise<void>;
}

export const useQueueStore = create<QueueState>((set, get) => ({
  tickets: [],
  currentCalling: [],
  processingTickets: [],
  loading: false,

  fetchQueue: async () => {
    set({ loading: true });
    const res = await queueApi.getQueue();
    if (res.success && res.data) {
      set({ tickets: res.data });
    }
    set({ loading: false });
  },

  createTicket: async (data) => {
    const res = await queueApi.createTicket(data);
    if (res.success && res.data) {
      set((state) => ({ tickets: [...state.tickets, res.data!] }));
      return res.data;
    }
    return null;
  },

  callNext: async (laneId) => {
    const res = await queueApi.callNext(laneId);
    if (res.success && res.data) {
      const calledTicket = res.data;
      set((state) => ({
        tickets: state.tickets.filter((t) => t.id !== calledTicket.id),
        currentCalling: [calledTicket],
        processingTickets: state.processingTickets,
      }));
      return calledTicket;
    }
    return null;
  },

  recall: async (ticketId) => {
    const res = await queueApi.recall(ticketId);
    if (res.success && res.data) {
      set({ currentCalling: [res.data] });
      return res.data;
    }
    return null;
  },

  markMissed: async (ticketId) => {
    const res = await queueApi.markMissed(ticketId);
    if (res.success && res.data) {
      const missedTicket = res.data;
      set((state) => {
        const newTickets = state.tickets.filter((t) => t.id !== ticketId);
        const newCalling = state.currentCalling.filter((t) => t.id !== ticketId);
        const isVoided = missedTicket.status === 'void';
        if (!isVoided) {
          newTickets.push(missedTicket);
        }
        return {
          tickets: newTickets,
          currentCalling: newCalling,
          processingTickets: state.processingTickets.filter((t) => t.id !== ticketId),
        };
      });
      return res.data;
    }
    return null;
  },

  complete: async (data) => {
    const res = await queueApi.complete(data);
    if (res.success) {
      set((state) => ({
        currentCalling: state.currentCalling.filter((t) => t.id !== data.ticketId),
        processingTickets: state.processingTickets.filter((t) => t.id !== data.ticketId),
        tickets: state.tickets.filter((t) => t.id !== data.ticketId),
      }));
      return true;
    }
    return false;
  },

  fetchProcessing: async () => {
    set({ loading: true });
    const res = await queueApi.getProcessing();
    if (res.success && res.data) {
      set({ processingTickets: res.data });
    }
    set({ loading: false });
  },

  fetchCurrentCalling: async () => {
    set({ loading: true });
    const res = await queueApi.getCurrentCalling();
    if (res.success && res.data) {
      set({ currentCalling: res.data });
    }
    set({ loading: false });
  },
}));
