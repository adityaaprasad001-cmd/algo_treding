import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';
import { DataTable } from '../../components/common/DataTable';
import { ModeBadge } from '../../components/common/ModeBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PnLValue } from '../../components/common/PnLValue';
import { StrategyActionsCell } from '../strategies/StrategyActionsCell';
import { formatCurrency } from '../../utils/formatters';

export function DashboardStrategiesTable() {
  const strategies = useTradingStore((s) => s.strategies);

  const columns = [
    {
      key: 'strategy',
      header: 'Strategy & Instruments',
      render: (row) => (
        <div>
          <div className="font-semibold text-[#E6E9EF]">{row.name}</div>
          <div className="text-[11px] text-[#9AA3B2] tabular-nums-mono mt-0.5 truncate max-w-[280px]">
            {row.instruments.join(' · ')} ({row.timeframe})
          </div>
        </div>
      ),
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (row) => <ModeBadge mode={row.mode} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.status}
          lossLimitStopped={row.lossLimitStopped}
          errorMessage={row.errorMessage}
          showErrorDetail
        />
      ),
    },
    {
      key: 'capital',
      header: 'Capital',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">
          {formatCurrency(row.allocatedCapital)}
        </span>
      ),
    },
    {
      key: 'todayPnl',
      header: "Today's P&L",
      align: 'right',
      render: (row) => <PnLValue value={row.todayPnl} />,
    },
    {
      key: 'tradesToday',
      header: 'Trades',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">{row.tradesToday}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => <StrategyActionsCell strategy={row} />,
    },
  ];

  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[#232833] flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[14px] font-semibold text-[#E6E9EF]">Strategies</h2>
          <p className="text-[11px] text-[#9AA3B2]">
            Active execution status, allocated capital, and quick controls
          </p>
        </div>
        <Link
          to="/strategies"
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4C8DFF] hover:underline py-1 shrink-0"
        >
          <span>Manage All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Desktop / Tablet Table */}
      <div className="hidden md:block">
        <DataTable columns={columns} rows={strategies} rowKey="id" compactRows />
      </div>

      {/* Mobile (<768px) Strategy Control Cards — ensures Start/Pause are immediately accessible at 390px */}
      <div className="md:hidden divide-y divide-[#232833]">
        {strategies.map((strat) => (
          <div key={strat.id} className="p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-[14px] text-[#E6E9EF] leading-snug">
                  {strat.name}
                </div>
                <div className="text-[11px] text-[#9AA3B2] tabular-nums-mono mt-0.5 truncate">
                  {strat.instruments.join(' · ')} ({strat.timeframe})
                </div>
              </div>
              <ModeBadge mode={strat.mode} />
            </div>

            <div className="flex items-center justify-between gap-2">
              <StatusBadge
                status={strat.status}
                lossLimitStopped={strat.lossLimitStopped}
                errorMessage={strat.errorMessage}
                showErrorDetail
              />
              <div className="text-right shrink-0">
                <div className="text-[10px] uppercase text-[#9AA3B2]">Today&apos;s P&amp;L</div>
                <PnLValue value={strat.todayPnl} />
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#9AA3B2] tabular-nums-mono">
                Cap: {formatCurrency(strat.allocatedCapital)} · {strat.tradesToday} trd
              </span>
              <StrategyActionsCell strategy={strat} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
