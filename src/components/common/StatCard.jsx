import React from 'react';

export function StatCard({
  label,
  value,
  valueNode,
  subtext,
  accentTone = 'neutral',
}) {
  const borderAccentMap = {
    neutral: 'border-[#232833]',
    profit: 'border-[#232833]',
    loss: 'border-[#232833]',
    warning: 'border-[#F5A524]/50',
  };

  return (
    <div
      className={`bg-[#12161D] border ${borderAccentMap[accentTone] || borderAccentMap.neutral} rounded-[8px] p-3.5 flex flex-col justify-between min-h-[82px]`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]">
          {label}
        </span>
      </div>

      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        {valueNode ? (
          valueNode
        ) : (
          <span className="tabular-nums-mono text-[19px] xl:text-[20px] font-semibold text-[#E6E9EF] tracking-tight truncate">
            {value}
          </span>
        )}
      </div>

      {subtext && (
        <div className="mt-1 text-[11px] text-[#9AA3B2] truncate">{subtext}</div>
      )}
    </div>
  );
}
