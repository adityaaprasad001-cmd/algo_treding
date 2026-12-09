import React from 'react';
import { DataTable } from '../../components/common/DataTable';
import { ModeBadge } from '../../components/common/ModeBadge';
import { PnLValue } from '../../components/common/PnLValue';
import { formatPercent } from '../../utils/formatters';

export function StrategyStatsTable({ stats }) {
  const columns = [
    {
      key: 'strategyName',
      header: 'Strategy',
      render: (row) => (
        <div className="flex items-center gap-2 min-w-[200px]">
          <span className="font-semibold text-[#E6E9EF]">{row.strategyName}</span>
          <ModeBadge mode={row.mode} />
        </div>
      ),
    },
    {
      key: 'totalPnl',
      header: 'Total P&L',
      align: 'right',
      render: (row) => <PnLValue value={row.totalPnl} />,
    },
    {
      key: 'trades',
      header: 'Trades',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">{row.trades}</span>
      ),
    },
    {
      key: 'winRate',
      header: 'Win Rate',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">
          {row.trades > 0 ? formatPercent(row.winRate, 1) : '—'}
        </span>
      ),
    },
    {
      key: 'avgWin',
      header: 'Average Win',
      align: 'right',
      render: (row) =>
        row.avgWin > 0 ? (
          <PnLValue value={row.avgWin} />
        ) : (
          <span className="tabular-nums-mono text-[#9AA3B2]">₹0.00</span>
        ),
    },
    {
      key: 'avgLoss',
      header: 'Average Loss',
      align: 'right',
      render: (row) =>
        row.avgLoss < 0 ? (
          <PnLValue value={row.avgLoss} />
        ) : (
          <span className="tabular-nums-mono text-[#9AA3B2]">₹0.00</span>
        ),
    },
    {
      key: 'maxDrawdown',
      header: 'Maximum Drawdown',
      align: 'right',
      render: (row) =>
        row.maxDrawdown < 0 ? (
          <PnLValue value={row.maxDrawdown} />
        ) : (
          <span className="tabular-nums-mono text-[#9AA3B2]">₹0.00</span>
        ),
    },
  ];

  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#232833]">
        <h2 className="text-[15px] font-semibold text-[#E6E9EF]">
          Per-Strategy Performance Statistics
        </h2>
        <p className="text-[12px] text-[#9AA3B2]">
          Computed directly from completed trades within the selected date range
        </p>
      </div>

      <DataTable columns={columns} rows={stats} rowKey="strategyId" />
    </section>
  );
}
