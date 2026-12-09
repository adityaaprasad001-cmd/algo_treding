import React, { useState } from 'react';
import { SlidersHorizontal, RotateCcw, Wifi, Pause, Play, ShieldAlert, Ban } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';

/**
 * Unobtrusive Phase 1 Simulation Diagnostics panel anchored in the sidebar footer
 * (and mobile More sheet) so the owner/reviewer can verify broker disconnect,
 * >5s stale-data warning, Qty-limit order rejection, and daily loss limit breach.
 */
export function SimulationControlsPopover({ compact = false }) {
  const [open, setOpen] = useState(false);

  const brokerConnected = useTradingStore((s) => s.account.brokerConnected);
  const feedPaused = useTradingStore((s) => s.feedPaused);
  const maxOrderQty = useTradingStore((s) => s.riskSettings.maxOrderQty);
  const toggleBrokerConnection = useTradingStore((s) => s.toggleBrokerConnection);
  const toggleFeedPause = useTradingStore((s) => s.toggleFeedPause);
  const submitSimulatedOrder = useTradingStore((s) => s.submitSimulatedOrder);
  const simulateDailyLossBreach = useTradingStore((s) => s.simulateDailyLossBreach);
  const resetSimulationSnapshot = useTradingStore((s) => s.resetSimulationSnapshot);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full min-h-[44px] px-3 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[12px] font-medium text-[#9AA3B2] hover:text-[#E6E9EF] flex items-center justify-between gap-2 transition-colors ${
          compact ? '' : ''
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#4C8DFF]" />
          <span>Mock Diagnostics</span>
        </span>
        <span className="text-[11px] text-[#4C8DFF]">{open ? 'Hide' : 'Test'}</span>
      </button>

      {open && (
        <div className="mt-2 p-2.5 rounded-[8px] border border-[#232833] bg-[#0E1116] space-y-1.5">
          <p className="text-[11px] text-[#9AA3B2] leading-[15px] pb-1 border-b border-[#232833]">
            Phase 1 fault-injection controls:
          </p>

          <button
            type="button"
            onClick={toggleBrokerConnection}
            className="w-full min-h-[44px] px-2.5 rounded-[6px] bg-[#12161D] hover:bg-[#1A1F28] border border-[#232833] text-left text-[12px] text-[#E6E9EF] flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <Wifi className="w-3.5 h-3.5 text-[#9AA3B2]" />
              <span>{brokerConnected ? 'Simulate Broker Disconnect' : 'Restore Broker Connection'}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={toggleFeedPause}
            className="w-full min-h-[44px] px-2.5 rounded-[6px] bg-[#12161D] hover:bg-[#1A1F28] border border-[#232833] text-left text-[12px] text-[#E6E9EF] flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              {feedPaused ? (
                <Play className="w-3.5 h-3.5 text-[#3DD68C]" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-[#F5A524]" />
              )}
              <span>{feedPaused ? 'Resume 1s Feed' : 'Pause Feed (>5s Stale Test)'}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              submitSimulatedOrder({
                strategyId: 'STRAT-01',
                symbol: 'NIFTY 31DEC FUT',
                side: 'BUY',
                type: 'LIMIT',
                qty: maxOrderQty + 150,
                price: 24440.0,
              })
            }
            className="w-full min-h-[44px] px-2.5 rounded-[6px] bg-[#12161D] hover:bg-[#1A1F28] border border-[#232833] text-left text-[12px] text-[#E6E9EF] flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <Ban className="w-3.5 h-3.5 text-[#F5A524]" />
              <span>Test &apos;Qty limit&apos; Rejection</span>
            </span>
          </button>

          <button
            type="button"
            onClick={simulateDailyLossBreach}
            className="w-full min-h-[44px] px-2.5 rounded-[6px] bg-[#12161D] hover:bg-[#1A1F28] border border-[#232833] text-left text-[12px] text-[#FF7A6E] flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-[#FF7A6E]" />
              <span>Simulate Daily Loss Breach</span>
            </span>
          </button>

          <button
            type="button"
            onClick={resetSimulationSnapshot}
            className="w-full min-h-[44px] px-2.5 rounded-[6px] bg-[#12161D] hover:bg-[#1A1F28] border border-[#232833] text-left text-[12px] text-[#9AA3B2] hover:text-[#E6E9EF] flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Mock Session</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
