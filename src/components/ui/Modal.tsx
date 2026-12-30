import { useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { clsx } from 'clsx';
import { useDialog } from '../../hooks/useDialog';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
};

export const Modal = ({ isOpen, onClose, title, children, footer, size = 'md' }: ModalProps) => {
  const ref = useDialog(isOpen, onClose);
  const titleId = useId();

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={clsx(
          'relative bg-white rounded-2xl shadow-xl w-full max-h-[90vh] flex flex-col animate-scale-in overflow-hidden outline-none',
          sizeClasses[size]
        )}
      >
        <div className="flex items-center justify-between gap-3 p-4 md:p-6 border-b border-gray-100">
          <h2 id={titleId} className="text-xl font-bold text-gray-900 min-w-0 break-words">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-11 h-11 shrink-0 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 md:p-6 overflow-y-auto">{children}</div>

        {footer && <div className="p-4 md:p-6 border-t border-gray-100 bg-gray-50/50">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};
