import React from 'react';
import { useTradingStore } from '../../store/useTradingStore';
import { PageHeader } from '../../components/common/PageHeader';
import { PnLValue } from '../../components/common/PnLValue';
import { ErrorBoundary } from '../../components/common/ErrorBoundary';
import { PositionsTable } from './PositionsTable';
import { OrdersPanel } from '../orders/OrdersPanel';
import { calculatePositionPnL } from '../../utils/financialMath';
import { formatCurrency, formatTimeHMS } from '../../utils/formatters';

export function PositionsOrdersPage() {
  const positions = useTradingStore((s) => s.positions);
  const account = useTradingStore((s) => s.account);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);

  const openUnrealizedPnl = positions.reduce(
    (sum, pos) => sum + calculatePositionPnL(pos),
    0
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Positions & Orders"
        subtitle="Monitor live open exposure, execute individual square-offs, and manage exchange order flow."
        lastUpdatedText={`Last updated ${formatTimeHMS(simulatedClockIso)}`}
        actions={
          <div className="flex flex-wrap items-center gap-3 bg-[#12161D] border border-[#232833] rounded-[8px] px-3.5 py-2">
            <div className="text-[12px]">
              <span className="text-[#9AA3B2]">Used Margin: </span>
              <span className="tabular-nums-mono font-semibold text-[#E6E9EF]">
                {formatCurrency(account.usedMargin)}
              </span>
            </div>
            <span className="text-[#232833]">|</span>
            <div className="text-[12px] inline-flex items-center gap-1.5">
              <span className="text-[#9AA3B2]">Open Unrealized P&amp;L:</span>
              <PnLValue value={openUnrealizedPnl} />
            </div>
          </div>
        }
      />

      {/* Open Positions Section */}
      <ErrorBoundary fallbackTitle="Open positions table unavailable">
        <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#232833] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-[#E6E9EF]">
                Open Positions ({positions.length})
              </h2>
              <p className="text-[12px] text-[#9AA3B2]">
                Real-time mark-to-market valuation updated every 1 second
              </p>
            </div>
          </div>

          <PositionsTable />
        </section>
      </ErrorBoundary>

      {/* Orders Section (Open / Executed / Rejected) */}
      <ErrorBoundary fallbackTitle="Orders panel unavailable">
        <OrdersPanel />
      </ErrorBoundary>
    </div>
  );
}
