import React from 'react';

export function LoadingState({ label = 'Loading trading telemetry…', rows = 4 }) {
  return (
    <div
      className="p-4 space-y-3"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="text-[12px] text-[#9AA3B2]">{label}</div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-9 rounded-[6px] bg-[#1A1F28] animate-pulse border border-[#232833]/60"
        />
      ))}
    </div>
  );
}
