import React from 'react';
import { ConfirmationDialog } from '../../components/dialogs/ConfirmationDialog';
import { formatCurrency } from '../../utils/formatters';

export function LiveModeConfirmDialog({ pendingSwitch, onConfirm, onCancel }) {
  const strategy = pendingSwitch?.strategy;
  const open = Boolean(strategy);

  return (
    <ConfirmationDialog
      open={open}
      title="Switch strategy to LIVE mode?"
      description={
        strategy
          ? `Switching "${strategy.name}" to LIVE mode authorizes real broker order placement using allocated capital (${formatCurrency(strategy.allocatedCapital)}). Please verify parameters and risk limits before confirming.`
          : ''
      }
      confirmLabel="Confirm LIVE Mode"
      cancelLabel="Keep Paper Mode"
      variant="danger"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {strategy && (
        <div className="p-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[12px] space-y-1">
          <div className="flex justify-between">
            <span className="text-[#9AA3B2]">Strategy:</span>
            <span className="text-[#E6E9EF] font-semibold">{strategy.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#9AA3B2]">Instruments:</span>
            <span className="text-[#E6E9EF] tabular-nums-mono">
              {strategy.instruments.join(', ')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#9AA3B2]">Allocated Capital:</span>
            <span className="text-[#E6E9EF] tabular-nums-mono">
              {formatCurrency(strategy.allocatedCapital)}
            </span>
          </div>
        </div>
      )}
    </ConfirmationDialog>
  );
}
