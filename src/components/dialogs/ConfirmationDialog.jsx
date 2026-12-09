import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';

export function ConfirmationDialog({
  open,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger', // 'danger' | 'primary' | 'warning'
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCancel?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const confirmStyleMap = {
    danger:
      'bg-[#B3433D] hover:bg-[#C64A43] text-white border border-[#FF7A6E]/40',
    warning:
      'bg-[#F5A524] hover:bg-[#FFBA42] text-[#0E1116] font-semibold border border-[#F5A524]',
    primary:
      'bg-[#4C8DFF] hover:bg-[#649CFF] text-[#0E1116] font-semibold border border-[#4C8DFF]',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel?.();
      }}
    >
      <div className="w-full max-w-[460px] bg-[#12161D] border border-[#232833] rounded-[8px] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-[18px] font-bold text-[#E6E9EF]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="min-w-[44px] min-h-[44px] -mt-1.5 -mr-1.5 inline-flex items-center justify-center rounded-[6px] text-[#9AA3B2] hover:text-[#E6E9EF] hover:bg-[#1A1F28] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {description && (
          <p id={descId} className="mt-2.5 text-[14px] leading-[20px] text-[#9AA3B2]">
            {description}
          </p>
        )}

        {children && <div className="mt-4">{children}</div>}

        <div className="mt-5 pt-4 border-t border-[#232833] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 rounded-[8px] border border-[#232833] bg-transparent hover:bg-[#1A1F28] text-[14px] font-medium text-[#E6E9EF] transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-4 rounded-[8px] text-[14px] font-medium transition-colors ${
              confirmStyleMap[variant] || confirmStyleMap.danger
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
