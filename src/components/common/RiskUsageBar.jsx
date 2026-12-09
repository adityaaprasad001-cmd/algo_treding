import React from 'react';

export function RiskUsageBar({
  label,
  currentLabel,
  limitLabel,
  percentage = 0,
  status = 'normal', // 'normal' | 'warning' | 'breached'
  helperText,
}) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));

  let barColor = '#4C8DFF';
  let statusBadge = null;

  if (status === 'breached') {
    barColor = '#FF7A6E';
    statusBadge = (
      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#B3433D]/20 border border-[#FF7A6E]/40 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#FF7A6E] whitespace-nowrap shrink-0">
        Breached
      </span>
    );
  } else if (status === 'warning' || clamped >= 85) {
    barColor = '#F5A524';
    statusBadge = (
      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#F5A524]/15 border border-[#F5A524]/40 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#F5A524] whitespace-nowrap shrink-0">
        {clamped >= 100 ? 'Limit Hit' : 'High'}
      </span>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[12px] font-medium text-[#E6E9EF] whitespace-nowrap">
            {label}
          </span>
          {statusBadge}
        </div>
        <span className="tabular-nums-mono text-[12px] text-[#9AA3B2] whitespace-nowrap ml-auto">
          <span className="text-[#E6E9EF] font-medium">{currentLabel}</span>
          {limitLabel ? ` / ${limitLabel}` : ''}
        </span>
      </div>

      <div
        className="w-full h-2 rounded-[4px] bg-[#0E1116] border border-[#232833] overflow-hidden"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${clamped}%`,
            backgroundColor: barColor,
          }}
        />
      </div>

      {helperText && (
        <p className="text-[11px] text-[#9AA3B2] leading-[15px]">{helperText}</p>
      )}
    </div>
  );
}
