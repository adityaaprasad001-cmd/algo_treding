import React, { useEffect } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';

export function ToastNotification() {
  const toasts = useTradingStore((s) => s.toasts);
  const dismissToast = useTradingStore((s) => s.dismissToast);
  const clearAllToasts = useTradingStore((s) => s.clearAllToasts);

  useEffect(() => {
    return () => {
      clearAllToasts();
    };
  }, [clearAllToasts]);

  if (!toasts || toasts.length === 0) return null;

  const styleByType = {
    success: {
      border: 'border-[#3DD68C]/50',
      icon: <CheckCircle2 className="w-4 h-4 text-[#3DD68C] shrink-0 mt-0.5" />,
    },
    error: {
      border: 'border-[#FF7A6E]/60',
      icon: <AlertCircle className="w-4 h-4 text-[#FF7A6E] shrink-0 mt-0.5" />,
    },
    warning: {
      border: 'border-[#F5A524]/60',
      icon: <AlertTriangle className="w-4 h-4 text-[#F5A524] shrink-0 mt-0.5" />,
    },
    info: {
      border: 'border-[#4C8DFF]/50',
      icon: <Info className="w-4 h-4 text-[#4C8DFF] shrink-0 mt-0.5" />,
    },
  };

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-32px)] max-w-[380px] pointer-events-none"
    >
      {toasts.map((toast) => {
        const meta = styleByType[toast.type] || styleByType.info;
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto bg-[#12161D] border ${meta.border} rounded-[8px] p-3.5 shadow-xl flex items-start gap-3`}
          >
            {meta.icon}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#E6E9EF] leading-tight">
                {toast.title}
              </p>
              {toast.message && (
                <p className="mt-1 text-[12px] text-[#9AA3B2] leading-[17px]">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="min-w-[44px] min-h-[44px] -my-1.5 -mr-1.5 inline-flex items-center justify-center rounded-[6px] text-[#9AA3B2] hover:text-[#E6E9EF] hover:bg-[#1A1F28] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
