import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';
import { riskValidationService } from '../../services/riskValidationService';
import { RiskUsageBar } from '../../components/common/RiskUsageBar';
import { formatCurrency } from '../../utils/formatters';

export function RiskSummaryPanel() {
  const todayPnl = useTradingStore((s) => s.account.todayPnl);
  const accountCapital = useTradingStore((s) => s.account.capital);
  const positions = useTradingStore((s) => s.positions);
  const strategies = useTradingStore((s) => s.strategies);
  const riskSettings = useTradingStore((s) => s.riskSettings);
  const dailyLossLimitBreached = useTradingStore((s) => s.dailyLossLimitBreached);

  const metrics = riskValidationService.computeRiskUsageMetrics({
    todayPnl,
    positions,
    strategies,
    accountCapital,
    riskSettings,
  });

  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] p-3.5 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-[14px] font-semibold text-[#E6E9EF]">Risk Limits</h2>
            <p className="text-[11px] text-[#9AA3B2]">Live session utilization</p>
          </div>
          <Link
            to="/risk"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4C8DFF] hover:underline py-1"
          >
            <span>Configure</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-3">
          <RiskUsageBar
            label="Daily Loss Limit"
            currentLabel={formatCurrency(metrics.lossAmount)}
            limitLabel={formatCurrency(metrics.dailyLossLimit)}
            percentage={metrics.dailyLossPct}
            status={
              dailyLossLimitBreached || metrics.dailyLossBreached
                ? 'breached'
                : metrics.dailyLossPct >= 75
                ? 'warning'
                : 'normal'
            }
            helperText={
              metrics.lossAmount === 0
                ? 'Net intraday P&L is currently positive (0% loss limit consumed).'
                : undefined
            }
          />

          <RiskUsageBar
            label="Open Positions"
            currentLabel={String(metrics.openPosCount)}
            limitLabel={String(metrics.maxPos)}
            percentage={metrics.openPosPct}
            status={metrics.maxPositionsReached ? 'warning' : 'normal'}
          />

          <RiskUsageBar
            label="Capital Allocated"
            currentLabel={formatCurrency(metrics.totalAllocated)}
            limitLabel={formatCurrency(metrics.accountCapital)}
            percentage={metrics.totalAllocatedPct}
            status={metrics.totalAllocatedPct >= 95 ? 'warning' : 'normal'}
            helperText={`Max single strategy: ${formatCurrency(metrics.highestStrategyCapital)} / ${formatCurrency(metrics.maxCapPerStrategy)}`}
          />
        </div>
      </div>
    </section>
  );
}
