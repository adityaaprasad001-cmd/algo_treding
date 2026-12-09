import React, { useState } from 'react';
import { useTradingStore } from '../../store/useTradingStore';
import { DataTable } from '../../components/common/DataTable';
import { PnLValue } from '../../components/common/PnLValue';
import { ModeBadge } from '../../components/common/ModeBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmationDialog } from '../../components/dialogs/ConfirmationDialog';
import { calculatePositionPnL } from '../../utils/financialMath';
import { formatPrice } from '../../utils/formatters';

export function PositionsTable({ compact = false }) {
  const positions = useTradingStore((s) => s.positions);
  const strategies = useTradingStore((s) => s.strategies);
  const squareOffPosition = useTradingStore((s) => s.squareOffPosition);

  const [pendingSquareOff, setPendingSquareOff] = useState(null);

  const strategyMap = Object.fromEntries(strategies.map((s) => [s.id, s]));

  const columns = [
    {
      key: 'symbol',
      header: 'Symbol',
      render: (pos) => (
        <span className="font-semibold text-[#E6E9EF] tabular-nums-mono whitespace-nowrap">
          {pos.symbol}
        </span>
      ),
    },
    {
      key: 'strategy',
      header: 'Strategy',
      render: (pos) => {
        const strat = strategyMap[pos.strategyId];
        return (
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-[#E6E9EF] truncate max-w-[180px]">
              {strat ? strat.name : pos.strategyId}
            </span>
            {strat && <ModeBadge mode={strat.mode} />}
          </div>
        );
      },
    },
    {
      key: 'side',
      header: 'Side',
      render: (pos) => {
        const isBuy = pos.side === 'BUY';
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold uppercase tracking-[0.04em] ${
              isBuy
                ? 'bg-[#1F7A52]/25 text-[#3DD68C] border border-[#3DD68C]/40'
                : 'bg-[#B3433D]/25 text-[#FF7A6E] border border-[#FF7A6E]/40'
            }`}
          >
            {pos.side}
          </span>
        );
      },
    },
    {
      key: 'qty',
      header: 'Quantity',
      align: 'right',
      render: (pos) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">{pos.qty}</span>
      ),
    },
    {
      key: 'avgPrice',
      header: compact ? 'Avg' : 'Average Price',
      align: 'right',
      render: (pos) => (
        <span className="tabular-nums-mono text-[#9AA3B2] whitespace-nowrap">
          ₹{formatPrice(pos.avgPrice)}
        </span>
      ),
    },
    {
      key: 'ltp',
      header: 'LTP',
      align: 'right',
      render: (pos) => (
        <span className="tabular-nums-mono text-[#E6E9EF] font-medium whitespace-nowrap">
          ₹{formatPrice(pos.ltp)}
        </span>
      ),
    },
    {
      key: 'pnl',
      header: 'P&L',
      align: 'right',
      render: (pos) => <PnLValue value={calculatePositionPnL(pos)} />,
    },
    {
      key: 'squareOff',
      header: 'Square Off',
      align: 'right',
      render: (pos) => (
        <button
          type="button"
          onClick={() => setPendingSquareOff(pos)}
          className="min-h-[44px] px-3 rounded-[8px] border border-[#FF7A6E]/50 bg-[#B3433D]/15 hover:bg-[#B3433D]/30 text-[#FF7A6E] text-[12px] font-semibold whitespace-nowrap transition-colors"
        >
          Square Off
        </button>
      ),
    },
  ];

  const emptyNode = (
    <EmptyState
      title="No open positions"
      description="All intraday positions are currently flat across strategies."
    />
  );

  // Live reference to the selected position so LTP/P&L stay fresh inside the confirmation modal
  const activeModalPos = pendingSquareOff
    ? positions.find((p) => p.id === pendingSquareOff.id) || pendingSquareOff
    : null;

  return (
    <>
      <div className="hidden md:block">
        <DataTable
          columns={columns}
          rows={positions}
          rowKey="id"
          emptyNode={emptyNode}
          compactRows={compact}
        />
      </div>

      <div className="md:hidden divide-y divide-[#232833]">
        {positions.length === 0 ? (
          emptyNode
        ) : (
          positions.map((pos) => {
            const strat = strategyMap[pos.strategyId];
            const isBuy = pos.side === 'BUY';
            return (
              <div key={pos.id} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[14px] text-[#E6E9EF] tabular-nums-mono">
                        {pos.symbol}
                      </span>
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10px] font-semibold uppercase ${
                          isBuy
                            ? 'bg-[#1F7A52]/25 text-[#3DD68C] border border-[#3DD68C]/40'
                            : 'bg-[#B3433D]/25 text-[#FF7A6E] border border-[#FF7A6E]/40'
                        }`}
                      >
                        {pos.side} · {pos.qty}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#9AA3B2]">
                      <span className="truncate max-w-[200px]">
                        {strat ? strat.name : pos.strategyId}
                      </span>
                      {strat && <ModeBadge mode={strat.mode} />}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] uppercase text-[#9AA3B2]">P&amp;L</div>
                    <PnLValue value={calculatePositionPnL(pos)} />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-[12px] text-[#9AA3B2] tabular-nums-mono">
                    Avg ₹{formatPrice(pos.avgPrice)} · LTP{' '}
                    <span className="text-[#E6E9EF] font-medium">
                      ₹{formatPrice(pos.ltp)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingSquareOff(pos)}
                    className="min-h-[44px] px-3 rounded-[8px] border border-[#FF7A6E]/50 bg-[#B3433D]/15 hover:bg-[#B3433D]/30 text-[#FF7A6E] text-[12px] font-semibold shrink-0"
                  >
                    Square Off
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(activeModalPos)}
        title="Square off position?"
        description="This places an immediate opposite market order to close the selected open position."
        confirmLabel="Confirm Square Off"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setPendingSquareOff(null)}
        onConfirm={() => {
          if (activeModalPos) {
            squareOffPosition(activeModalPos.id);
          }
          setPendingSquareOff(null);
        }}
      >
        {activeModalPos && (
          <div className="p-3.5 rounded-[8px] bg-[#0E1116] border border-[#232833] space-y-2 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-[#9AA3B2]">Instrument:</span>
              <span className="font-semibold text-[#E6E9EF] tabular-nums-mono">
                {activeModalPos.symbol}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#9AA3B2]">Position Side &amp; Quantity:</span>
              <span className="font-semibold text-[#E6E9EF] tabular-nums-mono">
                {activeModalPos.side} · {activeModalPos.qty} qty
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#9AA3B2]">Current LTP:</span>
              <span className="text-[#E6E9EF] tabular-nums-mono">
                ₹{formatPrice(activeModalPos.ltp)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-[#232833]">
              <span className="text-[#9AA3B2]">Estimated Realized P&amp;L:</span>
              <span className="font-semibold tabular-nums-mono">
                <PnLValue value={calculatePositionPnL(activeModalPos)} />
              </span>
            </div>
          </div>
        )}
      </ConfirmationDialog>
    </>
  );
}
