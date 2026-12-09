import { formatDateTimeCompact } from '../../../utils/formatters';

const TONE_CLASSES = Object.freeze({
  success: 'border-[#3DD68C]/40 bg-[#3DD68C]/10 text-[#3DD68C]',
  danger: 'border-[#FF7A6E]/40 bg-[#FF7A6E]/10 text-[#FF7A6E]',
  warning: 'border-[#F5A524]/40 bg-[#F5A524]/10 text-[#F5A524]',
  info: 'border-[#4C8DFF]/40 bg-[#4C8DFF]/10 text-[#4C8DFF]',
  neutral: 'border-[#232833] bg-[#1A1F28] text-[#9AA3B2]',
});

const TONE_DOT = Object.freeze({
  success: 'bg-[#3DD68C]',
  danger: 'bg-[#FF7A6E]',
  warning: 'bg-[#F5A524]',
  info: 'bg-[#4C8DFF]',
  neutral: 'bg-[#9AA3B2]',
});

/** Activity timeline — shared by the security page and the account activity panel. */
export default function SecurityActivityTimeline({ activity, emptyLabel = 'No security activity recorded yet.' }) {
  if (!Array.isArray(activity) || activity.length === 0) {
    return <p className="px-4 py-6 text-center text-[13px] text-[#9AA3B2]">{emptyLabel}</p>;
  }
  return (
    <ol className="px-4 py-3" aria-label="Security activity timeline">
      {activity.map((event, index) => {
        const tone = TONE_CLASSES[event.tone] ? event.tone : 'neutral';
        return (
          <li key={event.id || `${event.at}-${index}`} className="relative flex gap-3 py-2.5 pl-1">
            {index !== activity.length - 1 ? (
              <span className="absolute left-[7px] top-7 h-[calc(100%-16px)] w-px bg-[#232833]" aria-hidden="true" />
            ) : null}
            <span className={`mt-[5px] h-[7px] w-[7px] shrink-0 rounded-full ${TONE_DOT[tone]}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-[13px] font-medium text-[#E6E9EF]">{event.label}</span>
                <span className="font-mono text-[11px] text-[#9AA3B2]">{formatDateTimeCompact(event.at)}</span>
              </div>
              {event.detail ? <p className="mt-0.5 text-[12px] text-[#9AA3B2]">{event.detail}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
