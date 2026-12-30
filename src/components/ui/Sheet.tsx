import { useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';

interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Sheet = ({ isOpen, onClose, title, children }: SheetProps) => {
  const ref = useDialog(isOpen, onClose);
  const titleId = useId();

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full bg-white rounded-t-3xl shadow-2xl p-4 md:p-6 pb-safe max-h-[85vh] flex flex-col animate-slide-up outline-none"
      >
        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-4 shrink-0" />
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 id={titleId} className="text-lg font-bold text-gray-900 min-w-0 break-words">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="w-11 h-11 shrink-0 flex items-center justify-center text-gray-500 hover:text-gray-700 bg-gray-50 rounded-full">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-1">{children}</div>
      </div>
    </div>,
    document.body
  );
};
