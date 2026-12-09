import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function ErrorState({
  title = 'Component failed to render',
  message = 'A localized display error occurred. Core strategy controls and Kill Switch remain active.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="p-4 rounded-[8px] border border-[#FF7A6E]/40 bg-[#B3433D]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#FF7A6E] shrink-0 mt-0.5" />
        <div>
          <p className="text-[14px] font-semibold text-[#E6E9EF]">{title}</p>
          <p className="mt-0.5 text-[12px] text-[#9AA3B2]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] px-3.5 rounded-[8px] border border-[#232833] bg-[#12161D] hover:bg-[#1A1F28] text-[13px] font-medium text-[#E6E9EF] shrink-0"
        >
          Retry Render
        </button>
      )}
    </div>
  );
}
