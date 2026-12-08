import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 left-3 right-3 z-50 flex flex-col gap-2 sm:bottom-20 sm:left-auto sm:right-4 sm:max-w-sm md:bottom-6">
      {toasts.map((toast) => {
        const icon =
          toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#EF4444] sm:h-5 sm:w-5" />
          ) : toast.type === 'info' ? (
            <Info className="h-4 w-4 shrink-0 text-[#7DD3FC] sm:h-5 sm:w-5" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981] sm:h-5 sm:w-5" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-center gap-2.5 rounded-[20px] border border-[rgba(148,179,204,0.2)] bg-[#162B3C] px-3.5 py-2.5 text-xs font-medium text-[#F8FAFC] shadow-[0_10px_28px_-6px_rgba(5,12,20,0.55)] sm:gap-3 sm:px-4 sm:py-3 sm:text-sm"
          >
            {icon}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-1 opacity-70 hover:opacity-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
