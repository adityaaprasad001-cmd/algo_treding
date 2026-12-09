import React from 'react';
import { formatSignedPnL } from '../../utils/formatters';

export function PnLValue({ value, size = 'base', className = '' }) {
  const numeric = Number(value) || 0;
  const formatted = formatSignedPnL(numeric);

  let colorClass = 'text-[#9AA3B2]';
  if (numeric > 0.004) {
    colorClass = 'text-[#3DD68C]';
  } else if (numeric < -0.004) {
    colorClass = 'text-[#FF7A6E]';
  }

  const sizeMap = {
    sm: 'text-[13px]',
    base: 'text-[14px]',
    lg: 'text-[18px] font-semibold',
    xl: 'text-[20px] sm:text-[22px] font-semibold',
  };

  return (
    <span
      className={`tabular-nums-mono font-medium whitespace-nowrap ${colorClass} ${sizeMap[size] || sizeMap.base} ${className}`}
    >
      {formatted}
    </span>
  );
}
