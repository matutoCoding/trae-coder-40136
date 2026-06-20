import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const colors = {
  success: 'bg-green-500/20 border-green-500/50 text-green-400',
  error: 'bg-red-500/20 border-red-500/50 text-red-400',
  warning: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400',
  info: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
};

export default function Notification() {
  const { notification, hideNotification } = useAppStore();

  if (!notification || !notification.visible) return null;

  const Icon = icons[notification.type];

  return (
    <div className="fixed top-4 right-4 z-50 animate-slideIn">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-md ${colors[notification.type]} min-w-[300px] shadow-lg`}>
        <Icon size={20} className="flex-shrink-0" />
        <p className="flex-1 text-sm">{notification.message}</p>
        <button
          onClick={hideNotification}
          className="p-1 hover:bg-white/10 rounded transition-colors"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
