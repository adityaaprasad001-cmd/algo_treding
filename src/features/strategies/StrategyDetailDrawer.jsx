import React, { useEffect, useState } from 'react';
import { X, AlertTriangle, Lock } from 'lucide-react';
import { STRATEGY_STATUS, TRADING_MODE } from '../../constants/tradingConstants';
import { useTradingStore } from '../../store/useTradingStore';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ModeBadge } from '../../components/common/ModeBadge';
import { PnLValue } from '../../components/common/PnLValue';
import { StrategyActionsCell } from './StrategyActionsCell';
import {
  formatCurrency,
  formatDateTimeCompact,
  formatPrice,
} from '../../utils/formatters';

export function StrategyDetailDrawer({ strategyId, onClose, onRequestModeSwitch }) {
  const strategy = useTradingStore((s) =>
    s.strategies.find((item) => item.id === strategyId)
  );
  const strategies = useTradingStore((s) => s.strategies);
  const accountCapital = useTradingStore((s) => s.account.capital);
  const trades = useTradingStore((s) => s.trades);
  const maxCapLimit = useTradingStore((s) => s.riskSettings.maxCapitalPerStrategy);
  const updateStrategyCapital = useTradingStore((s) => s.updateStrategyCapital);

  const [capitalInput, setCapitalInput] = useState('');
  const [capitalError, setCapitalError] = useState(null);

  useEffect(() => {
    if (strategy) {
      setCapitalInput(String(strategy.allocatedCapital));
      setCapitalError(null);
    }
  }, [strategy?.id, strategy?.allocatedCapital]);

  useEffect(() => {
    if (!strategyId) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [strategyId, onClose]);

  if (!strategy) return null;

  const recentTrades = trades
    .filter((t) => t.strategyId === strategy.id)
    .sort((a, b) => new Date(b.exitTime).getTime() - new Date(a.exitTime).getTime())
    .slice(0, 6);

  const handleCapitalSave = (e) => {
    e.preventDefault();
    const res = updateStrategyCapital(strategy.id, capitalInput);
    if (!res.ok) {
      setCapitalError(res.error);
    } else {
      setCapitalError(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label={`Strategy details for ${strategy.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-[560px] h-full bg-[#12161D] border-l border-[#232833] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#232833] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2] tabular-nums-mono">
                {strategy.id}
              </span>
              <ModeBadge mode={strategy.mode} />
              <StatusBadge
                status={strategy.status}
                lossLimitStopped={strategy.lossLimitStopped}
              />
            </div>
            <h2 className="mt-1.5 text-[18px] font-bold text-[#E6E9EF]">
              {strategy.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close strategy details"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[#9AA3B2] hover:text-[#E6E9EF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Error Banner if strategy is in ERROR */}
          {strategy.status === STRATEGY_STATUS.ERROR && strategy.errorMessage && (
            <div
              role="alert"
              className="p-3.5 rounded-[8px] border border-[#FF7A6E]/50 bg-[#B3433D]/15 flex items-start gap-3"
            >
              <AlertTriangle className="w-4 h-4 text-[#FF7A6E] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[13px] font-semibold text-[#FF7A6E]">
                  Execution Fault — Requires Acknowledgment
                </p>
                <p className="text-[12px] text-[#E6E9EF]">{strategy.errorMessage}</p>
                <p className="text-[11px] text-[#9AA3B2]">
                  This strategy cannot be started until the error has been acknowledged.
                </p>
              </div>
            </div>
          )}

          {/* Controls & Mode Bar */}
          <div className="p-3.5 rounded-[8px] bg-[#0E1116] border border-[#232833] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-[#9AA3B2]">Execution Mode:</span>
              <button
                type="button"
                onClick={() =>
                  onRequestModeSwitch(
                    strategy,
                    strategy.mode === TRADING_MODE.LIVE
                      ? TRADING_MODE.PAPER
                      : TRADING_MODE.LIVE
                  )
                }
                className="min-h-[44px] px-3 rounded-[8px] border border-[#232833] bg-[#12161D] hover:bg-[#1A1F28] text-[12px] font-medium text-[#E6E9EF] inline-flex items-center gap-2"
              >
                <ModeBadge mode={strategy.mode} />
                <span className="text-[#4C8DFF]">
                  Switch to {strategy.mode === TRADING_MODE.LIVE ? 'Paper' : 'Live'}
                </span>
              </button>
            </div>

            <StrategyActionsCell strategy={strategy} />
          </div>

          {/* Description & Metadata */}
          <section className="space-y-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#9AA3B2]">
              Strategy Overview
            </h3>
            <p className="text-[14px] text-[#E6E9EF] leading-[21px]">
              {strategy.description}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-[8px] bg-[#0E1116] border border-[#232833]">
                <div className="text-[11px] text-[#9AA3B2] uppercase">Timeframe</div>
                <div className="mt-1 text-[14px] font-semibold text-[#E6E9EF] tabular-nums-mono">
                  {strategy.timeframe}
                </div>
              </div>
              <div className="p-3 rounded-[8px] bg-[#0E1116] border border-[#232833]">
                <div className="text-[11px] text-[#9AA3B2] uppercase">Today&apos;s P&amp;L</div>
                <div className="mt-1">
                  <PnLValue value={strategy.todayPnl} />
                </div>
              </div>
              <div className="p-3 rounded-[8px] bg-[#0E1116] border border-[#232833] col-span-2 sm:col-span-1">
                <div className="text-[11px] text-[#9AA3B2] uppercase">Trades Today</div>
                <div className="mt-1 text-[14px] font-semibold text-[#E6E9EF] tabular-nums-mono">
                  {strategy.tradesToday}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-[8px] bg-[#0E1116] border border-[#232833]">
              <div className="text-[11px] text-[#9AA3B2] uppercase">Instruments</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {strategy.instruments.map((inst) => (
                  <span
                    key={inst}
                    className="px-2.5 py-1 rounded-[6px] bg-[#12161D] border border-[#232833] text-[12px] text-[#E6E9EF] tabular-nums-mono"
                  >
                    {inst}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Allocated Capital with centralized Risk Validation */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#9AA3B2]">
                Allocated Capital
              </h3>
              <span className="text-[11px] text-[#9AA3B2] tabular-nums-mono">
                Per-Strategy Max: {formatCurrency(maxCapLimit)} · Account Unallocated:{' '}
                {formatCurrency(
                  Math.max(
                    0,
                    accountCapital -
                      strategies.reduce(
                        (sum, s) => sum + (Number(s.allocatedCapital) || 0),
                        0
                      )
                  )
                )}
              </span>
            </div>

            <form onSubmit={handleCapitalSave} className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="strategy-capital-input" className="sr-only">
                  Allocated Capital (INR)
                </label>
                <input
                  id="strategy-capital-input"
                  type="number"
                  step="1000"
                  value={capitalInput}
                  onChange={(e) => {
                    setCapitalInput(e.target.value);
                    if (capitalError) setCapitalError(null);
                  }}
                  className={`flex-1 min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border ${
                    capitalError ? 'border-[#FF7A6E]' : 'border-[#232833]'
                  } text-[14px] text-[#E6E9EF] tabular-nums-mono`}
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-[8px] bg-[#4C8DFF] hover:bg-[#649CFF] text-[#0E1116] text-[13px] font-semibold shrink-0 transition-colors"
                >
                  Update Capital
                </button>
              </div>
              {capitalError && (
                <p role="alert" className="text-[12px] text-[#FF7A6E]">
                  {capitalError}
                </p>
              )}
            </form>
          </section>

          {/* Read-only Strategy Parameters */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#9AA3B2]">
                Engine Parameters
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#9AA3B2]">
                <Lock className="w-3 h-3" />
                <span>Read-only in Control Panel</span>
              </span>
            </div>

            <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] divide-y divide-[#232833]">
              {Object.entries(strategy.params || {}).map(([key, val]) => (
                <div
                  key={key}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <span className="text-[#9AA3B2] font-mono text-[12px]">{key}</span>
                  <span className="text-[#E6E9EF] font-medium tabular-nums-mono">
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Trades for this Strategy */}
          <section className="space-y-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#9AA3B2]">
              Recent Completed Trades ({recentTrades.length})
            </h3>

            {recentTrades.length === 0 ? (
              <div className="p-4 rounded-[8px] border border-[#232833] bg-[#0E1116] text-[13px] text-[#9AA3B2] text-center">
                No completed trades recorded for this strategy.
              </div>
            ) : (
              <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#232833] text-[11px] uppercase text-[#9AA3B2]">
                      <th className="px-3 py-2">Exit Time</th>
                      <th className="px-3 py-2">Symbol</th>
                      <th className="px-3 py-2">Side</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Exit</th>
                      <th className="px-3 py-2 text-right">P&amp;L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232833] text-[12px]">
                    {recentTrades.map((tr) => (
                      <tr key={tr.id}>
                        <td className="px-3 py-2 text-[#9AA3B2] tabular-nums-mono whitespace-nowrap">
                          {formatDateTimeCompact(tr.exitTime)}
                        </td>
                        <td className="px-3 py-2 text-[#E6E9EF] font-medium whitespace-nowrap">
                          {tr.symbol}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`text-[11px] font-semibold ${
                              tr.side === 'BUY' ? 'text-[#3DD68C]' : 'text-[#FF7A6E]'
                            }`}
                          >
                            {tr.side}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums-mono text-[#E6E9EF]">
                          {tr.qty}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums-mono text-[#9AA3B2]">
                          {formatPrice(tr.exitPrice)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <PnLValue value={tr.pnl} size="sm" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
