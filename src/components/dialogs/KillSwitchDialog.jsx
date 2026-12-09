import React, { useEffect, useState } from 'react';
import { ConfirmationDialog } from './ConfirmationDialog';
import { useTradingStore } from '../../store/useTradingStore';

export function KillSwitchDialog() {
  const open = useTradingStore((s) => s.killDialogOpen);
  const closeKillDialog = useTradingStore((s) => s.closeKillDialog);
  const executeKillSwitch = useTradingStore((s) => s.executeKillSwitch);
  const openPositionsCount = useTradingStore((s) => s.positions.length);
  const openOrdersCount = useTradingStore(
    (s) => s.orders.filter((o) => o.status === 'open').length
  );

  const [squareOffAll, setSquareOffAll] = useState(true);

  // Reset checkbox to checked-by-default every time the dialog opens (BRD Section 6 / Page 5)
  useEffect(() => {
    if (open) {
      setSquareOffAll(true);
    }
  }, [open]);

  return (
    <ConfirmationDialog
      open={open}
      title="Stop all trading?"
      description="This stops every strategy and cancels all open orders. You will need to start strategies again one by one."
      cancelLabel="Cancel"
      confirmLabel="Stop all trading"
      variant="danger"
      onCancel={closeKillDialog}
      onConfirm={() => executeKillSwitch({ squareOffPositions: squareOffAll })}
    >
      <div className="space-y-3">
        <div className="p-3 rounded-[8px] bg-[#0E1116] border border-[#232833] flex items-center justify-between text-[12px] text-[#9AA3B2]">
          <span>Open positions: <strong className="text-[#E6E9EF] tabular-nums-mono">{openPositionsCount}</strong></span>
          <span>Open orders to cancel: <strong className="text-[#E6E9EF] tabular-nums-mono">{openOrdersCount}</strong></span>
        </div>

        <label className="min-h-[44px] px-3 py-2 rounded-[8px] border border-[#232833] bg-[#1A1F28]/60 hover:bg-[#1A1F28] flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={squareOffAll}
            onChange={(e) => setSquareOffAll(e.target.checked)}
            className="w-4 h-4 rounded accent-[#FF7A6E] cursor-pointer"
          />
          <span className="text-[14px] text-[#E6E9EF] font-medium">
            Also square off all open positions
          </span>
        </label>
      </div>
    </ConfirmationDialog>
  );
}
