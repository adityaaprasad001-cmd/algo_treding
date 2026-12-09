import React from 'react';

export function PageHeader({ title, subtitle, lastUpdatedText, actions }) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3 border-b border-[#232833]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-[22px] leading-[28px] font-bold text-[#E6E9EF] tracking-tight">
            {title}
          </h1>
          {lastUpdatedText && (
            <span className="text-[12px] text-[#9AA3B2] tabular-nums-mono">
              {lastUpdatedText}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 text-[13px] text-[#9AA3B2]">{subtitle}</p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </header>
  );
}
