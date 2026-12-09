import React from 'react';
import { TRADING_MODE } from '../../constants/tradingConstants';

export function ModeBadge({ mode, className = '' }) {
  const isLive = String(mode || '').toLowerCase() === TRADING_MODE.LIVE;

  if (isLive) {
    return (
      <span
        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-[4px] border border-[#FF7A6E] bg-[#B3433D]/15 text-[#FF7A6E] text-[11px] font-semibold tracking-[0.05em] uppercase whitespace-nowrap ${className}`}
      >
        LIVE
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-[4px] border border-[#9AA3B2]/50 bg-[#1A1F28] text-[#9AA3B2] text-[11px] font-semibold tracking-[0.05em] uppercase whitespace-nowrap ${className}`}
    >
      PAPER
    </span>
  );
}
