import React from 'react';

const TONE_COLOR = {
  accent: '#4C8DFF',
  success: '#3DD68C',
  warning: '#F5A524',
  danger: '#FF7A6E',
  neutral: '#9AA3B2',
};

export function ProgressBar({
  label,
  value = 0,
  tone = 'accent',
  showValue = true,
  size = 'md',
  className = '',
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const color = TONE_COLOR[tone] || TONE_COLOR.accent;

  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          {label && <span className="text-[12px] font-medium text-[#E6E9EF]">{label}</span>}
          {showValue && (
            <span className="text-[12px] tabular-nums-mono text-[#9AA3B2] ml-auto">{clamped}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className={`w-full ${size === 'sm' ? 'h-1.5' : 'h-2'} rounded-[4px] bg-[#0E1116] border border-[#232833] overflow-hidden`}
      >
        <div
          className="h-full transition-all duration-300"
          style={{ width: `${clamped}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
