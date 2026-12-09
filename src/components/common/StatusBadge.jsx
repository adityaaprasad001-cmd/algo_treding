import React from 'react';
import { STRATEGY_STATUS, STRATEGY_STATUS_META } from '../../constants/tradingConstants';

export function StatusBadge({
  status,
  lossLimitStopped = false,
  errorMessage = null,
  showErrorDetail = false,
}) {
  const normalized = String(status || STRATEGY_STATUS.STOPPED).toLowerCase();
  const meta = STRATEGY_STATUS_META[normalized] || STRATEGY_STATUS_META.stopped;

  const isLossLimitStopped =
    normalized === STRATEGY_STATUS.STOPPED && Boolean(lossLimitStopped);

  const label = isLossLimitStopped ? 'Stopped - loss limit' : meta.label;
  const dotColor = isLossLimitStopped ? '#FF7A6E' : meta.dotColor;
  const textColor = isLossLimitStopped ? '#FF7A6E' : meta.textColor;

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <span className="inline-flex items-center gap-2 text-[13px] font-medium whitespace-nowrap">
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
        />
        <span style={{ color: textColor }}>{label}</span>
      </span>
      {normalized === STRATEGY_STATUS.ERROR && errorMessage && showErrorDetail && (
        <span className="text-[11px] leading-[15px] text-[#FF7A6E] max-w-[260px]">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
