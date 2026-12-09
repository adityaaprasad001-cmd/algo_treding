import React, { useMemo, useState } from 'react';
import { PERFORMANCE_RANGES, REFERENCE_DATE } from '../../constants/tradingConstants';
import { useTradingStore } from '../../store/useTradingStore';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { PnLValue } from '../../components/common/PnLValue';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorBoundary } from '../../components/common/ErrorBoundary';
import { EquityCurveChart } from './EquityCurveChart';
import { DailyPnLChart } from './DailyPnLChart';
import { StrategyStatsTable } from './StrategyStatsTable';
import {
  buildPerformanceChartData,
  calculateStrategyPerformanceStats,
  filterTradesByRange,
} from '../../utils/financialMath';
import { formatPercent, formatTimeHMS } from '../../utils/formatters';

export function PerformancePage() {
  const trades = useTradingStore((s) => s.trades);
  const strategies = useTradingStore((s) => s.strategies);
  const accountCapital = useTradingStore((s) => s.account.capital);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);

  const [selectedRange, setSelectedRange] = useState('1m');

  const rangeTrades = useMemo(
    () => filterTradesByRange(trades, selectedRange, REFERENCE_DATE),
    [trades, selectedRange]
  );

  const chartModel = useMemo(
    () =>
      buildPerformanceChartData({
        allTrades: trades,
        rangeTrades,
        rangeId: selectedRange,
        sessionOpeningCapital: accountCapital,
        referenceDate: REFERENCE_DATE,
      }),
    [trades, rangeTrades, selectedRange, accountCapital]
  );

  const strategyStats = useMemo(
    () => calculateStrategyPerformanceStats(strategies, rangeTrades),
    [strategies, rangeTrades]
  );

  const summary = useMemo(() => {
    const count = rangeTrades.length;
    const winCount = rangeTrades.filter((t) => Number(t.pnl) > 0).length;
    const winRate = count > 0 ? (winCount / count) * 100 : 0;

    return {
      netPnl: chartModel.netPnl,
      count,
      winRate,
      maxDrawdown: chartModel.maxDrawdown,
    };
  }, [rangeTrades, chartModel.netPnl, chartModel.maxDrawdown]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Performance"
        subtitle="Portfolio realized equity curve, session P&L distribution, and per-strategy statistics."
        lastUpdatedText={`Last updated ${formatTimeHMS(simulatedClockIso)}`}
        actions={
          <div
            role="group"
            aria-label="Performance date range"
            className="inline-flex flex-wrap rounded-[8px] border border-[#232833] bg-[#12161D] p-1 gap-1"
          >
            {PERFORMANCE_RANGES.map((range) => {
              const active = selectedRange === range.id;
              return (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => setSelectedRange(range.id)}
                  className={`min-h-[44px] px-3.5 rounded-[6px] text-[12px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#4C8DFF] text-[#0E1116]'
                      : 'text-[#9AA3B2] hover:text-[#E6E9EF] hover:bg-[#1A1F28]'
                  }`}
                >
                  {range.label}
                </button>
              );
            })}
          </div>
        }
      />

      {/* Period Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard
          label="Period Realized P&L"
          valueNode={<PnLValue value={summary.netPnl} size="xl" />}
          subtext={`Selected range: ${PERFORMANCE_RANGES.find((r) => r.id === selectedRange)?.label}`}
        />
        <StatCard
          label="Completed Trades"
          value={String(summary.count)}
          subtext="Closed executions in period"
        />
        <StatCard
          label="Overall Win Rate"
          value={summary.count > 0 ? formatPercent(summary.winRate, 1) : '0.0%'}
          subtext="Winning trades / total trades"
        />
        <StatCard
          label="Period Max Drawdown"
          valueNode={<PnLValue value={summary.maxDrawdown} size="xl" />}
          subtext="Peak-to-trough realized decline"
        />
      </section>

      {rangeTrades.length === 0 ? (
        <section className="bg-[#12161D] border border-[#232833] rounded-[8px]">
          <EmptyState
            title="No completed trades in this range"
            description="Select a wider date range to inspect historical equity and strategy analytics."
          />
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <ErrorBoundary fallbackTitle="Equity curve chart unavailable">
            <EquityCurveChart
              data={chartModel.equityPoints}
              startingEquity={chartModel.startingEquity}
              endingEquity={chartModel.endingEquity}
            />
          </ErrorBoundary>
          <ErrorBoundary fallbackTitle="Daily P&L chart unavailable">
            <DailyPnLChart data={chartModel.pnlBars} rangeId={selectedRange} />
          </ErrorBoundary>
        </div>
      )}

      <ErrorBoundary fallbackTitle="Strategy performance table unavailable">
        <StrategyStatsTable stats={strategyStats} />
      </ErrorBoundary>
    </div>
  );
}
