import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { PnLValue } from '../../components/common/PnLValue';
import { ErrorBoundary } from '../../components/common/ErrorBoundary';
import { IntradayPnLChart } from './IntradayPnLChart';
import { RiskSummaryPanel } from './RiskSummaryPanel';
import { DashboardStrategiesTable } from './DashboardStrategiesTable';
import { PositionsTable } from '../positions/PositionsTable';
import { LatestAlertsPanel } from './LatestAlertsPanel';
import {
  formatCurrency,
  formatSignedPercent,
  formatTimeHMS,
} from '../../utils/formatters';

export function DashboardPage() {
  const account = useTradingStore((s) => s.account);
  const positions = useTradingStore((s) => s.positions);
  const riskSettings = useTradingStore((s) => s.riskSettings);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);

  const marginUtilizationPct =
    account.capital > 0 ? ((account.usedMargin / account.capital) * 100).toFixed(1) : '0.0';
  const returnOnCapitalPct =
    account.capital > 0 ? (account.todayPnl / account.capital) * 100 : 0;

  return (
    <div className="space-y-3">
      {/* 7.1 Page Header */}
      <PageHeader
        title="Dashboard"
        lastUpdatedText={`Last updated ${formatTimeHMS(simulatedClockIso)} — refreshes every 1s`}
      />

      {/* 7.2 Account Summary Cards (5 across on desktop) */}
      <section
        aria-label="Account summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3"
      >
        <StatCard
          label="Total Capital"
          value={formatCurrency(account.capital)}
          subtext="Settled session capital"
        />
        <StatCard
          label="Used Margin"
          value={formatCurrency(account.usedMargin)}
          subtext={`${marginUtilizationPct}% of total capital`}
        />
        <StatCard
          label="Available Margin"
          value={formatCurrency(account.availableMargin)}
          subtext="Free margin for orders"
        />
        <StatCard
          label="Today's P&L"
          valueNode={<PnLValue value={account.todayPnl} size="xl" />}
          subtext={`${formatSignedPercent(returnOnCapitalPct)} intraday return`}
        />
        <StatCard
          label="Open Positions"
          value={`${positions.length}`}
          subtext={`Limit: ${positions.length} / ${riskSettings.maxOpenPositions} max`}
          accentTone={
            positions.length >= riskSettings.maxOpenPositions ? 'warning' : 'neutral'
          }
        />
      </section>

      {/* 7.3 Intraday P&L and Risk (2:1 layout on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 min-w-0">
          <ErrorBoundary fallbackTitle="Intraday P&L chart unavailable">
            <IntradayPnLChart />
          </ErrorBoundary>
        </div>
        <div className="lg:col-span-1 min-w-0">
          <ErrorBoundary fallbackTitle="Risk summary unavailable">
            <RiskSummaryPanel />
          </ErrorBoundary>
        </div>
      </div>

      {/* 7.4 Strategies Table */}
      <ErrorBoundary fallbackTitle="Strategies table unavailable">
        <DashboardStrategiesTable />
      </ErrorBoundary>

      {/* 7.5 Positions and Alerts (2:1 layout on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 min-w-0">
          <ErrorBoundary fallbackTitle="Open positions table unavailable">
            <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden h-full">
              <div className="px-4 py-2.5 border-b border-[#232833] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-semibold text-[#E6E9EF]">
                    Open Positions ({positions.length})
                  </h2>
                  <p className="text-[11px] text-[#9AA3B2]">
                    Live mark-to-market exposure and single-position square-off
                  </p>
                </div>
                <Link
                  to="/positions-orders"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4C8DFF] hover:underline py-1"
                >
                  <span>Positions &amp; Orders</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <PositionsTable compact />
            </section>
          </ErrorBoundary>
        </div>

        <div className="lg:col-span-1 min-w-0">
          <ErrorBoundary fallbackTitle="Alerts feed unavailable">
            <LatestAlertsPanel />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
