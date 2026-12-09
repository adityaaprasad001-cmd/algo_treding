import React from 'react';
import { formatDateTimeCompact } from '../../../utils/formatters';

const TONE_DOT = {
  neutral: '#9AA3B2',
  info: '#4C8DFF',
  warning: '#F5A524',
  success: '#3DD68C',
  danger: '#FF7A6E',
};

/** Newest-first KYC timeline. */
export function KycTimeline({ events = [], emptyText = 'No events recorded yet.', className = '' }) {
  if (!events || events.length === 0) {
    return <p className={`text-[12px] text-[#9AA3B2] ${className}`}>{emptyText}</p>;
  }

  return (
    <ol className={`space-y-0 ${className}`} aria-label="KYC timeline">
      {events.map((event, index) => (
        <li key={event.id || `${event.at}-${index}`} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 border border-[#0E1116]"
              style={{ backgroundColor: TONE_DOT[event.tone] || TONE_DOT.neutral }}
            />
            {index < events.length - 1 && <span aria-hidden="true" className="w-px flex-1 bg-[#232833]" />}
          </div>
          <div className="pb-4 min-w-0">
            <p className="text-[13px] font-medium text-[#E6E9EF] leading-tight">{event.label}</p>
            {event.detail && <p className="mt-0.5 text-[12px] text-[#9AA3B2] leading-[17px] break-words">{event.detail}</p>}
            <p className="mt-1 text-[11px] text-[#9AA3B2] tabular-nums-mono">{formatDateTimeCompact(event.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
