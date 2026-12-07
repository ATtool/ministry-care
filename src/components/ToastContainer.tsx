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
            <Info className="h-4 w-4 shrink-0 text-[#06B6D4] sm:h-5 sm:w-5" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22C55E] sm:h-5 sm:w-5" />
          );

        const glowClass =
          toast.type === 'error'
            ? 'border-l-4 border-l-[#EF4444] dark:shadow-[0_0_18px_-3px_rgba(239,68,68,0.45)]'
            : toast.type === 'info'
              ? 'border-l-4 border-l-[#06B6D4] dark:shadow-[0_0_18px_-3px_rgba(6,182,212,0.45)]'
              : 'border-l-4 border-l-[#22C55E] dark:shadow-[0_0_18px_-3px_rgba(34,197,94,0.45)]';

        return (
          <div
            key={toast.id}
            className={`${glowClass} flex items-center gap-2.5 rounded-2xl border border-slate-700/60 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-white shadow-xl dark:border-white/10 dark:bg-[#111317] dark:text-white sm:gap-3 sm:px-4 sm:py-3 sm:text-sm`}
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
