import { create } from 'zustand';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface AppState {
  notification: {
    message: string;
    type: NotificationType;
    visible: boolean;
  } | null;
  refreshInterval: number;
  showNotification: (message: string, type?: NotificationType) => void;
  hideNotification: () => void;
  setRefreshInterval: (interval: number) => void;
}

export const useAppStore = create<AppState>((set) => ({
  notification: null,
  refreshInterval: 5000,

  showNotification: (message, type = 'info') => {
    set({
      notification: {
        message,
        type,
        visible: true,
      },
    });
    setTimeout(() => {
      set({ notification: null });
    }, 3000);
  },

  hideNotification: () => {
    set({ notification: null });
  },

  setRefreshInterval: (interval) => {
    set({ refreshInterval: interval });
  },
}));
