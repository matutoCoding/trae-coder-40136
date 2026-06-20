import { useEffect, ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
}

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  onConfirm,
  confirmText = '确认',
  cancelText = '取消',
  loading = false,
}: ModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-gov border border-gov-light/30 rounded-2xl shadow-2xl animate-fadeIn">
        <div className="flex items-center justify-between p-6 border-b border-gov-light/30">
          <h3 className="text-xl font-semibold text-white">{title}</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gov-light/50 rounded-lg transition-colors text-gray-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
        {onConfirm && (
          <div className="flex justify-end gap-3 p-6 border-t border-gov-light/30">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-6 py-2 rounded-lg bg-gov-light/50 text-gray-300 hover:bg-gov-light transition-colors disabled:opacity-50"
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="px-6 py-2 rounded-lg bg-gov-accent text-white hover:bg-gov-glow transition-colors disabled:opacity-50"
            >
              {loading ? '处理中...' : confirmText}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
