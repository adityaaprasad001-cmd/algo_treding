import React, { useMemo, useState } from 'react';
import {
  STRATEGY_STATUS_META,
  TRADING_MODE,
} from '../../constants/tradingConstants';
import { useTradingStore } from '../../store/useTradingStore';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ModeBadge } from '../../components/common/ModeBadge';
import { PnLValue } from '../../components/common/PnLValue';
import { EmptyState } from '../../components/common/EmptyState';
import { StrategyActionsCell } from './StrategyActionsCell';
import { StrategyDetailDrawer } from './StrategyDetailDrawer';
import { LiveModeConfirmDialog } from './LiveModeConfirmDialog';
import { formatCurrency, formatTimeHMS } from '../../utils/formatters';

export function StrategiesPage() {
  const strategies = useTradingStore((s) => s.strategies);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);
  const setStrategyMode = useTradingStore((s) => s.setStrategyMode);

  const [sortConfig, setSortConfig] = useState({
    key: 'todayPnl',
    direction: 'desc',
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [selectedStrategyId, setSelectedStrategyId] = useState(null);
  const [pendingLiveSwitch, setPendingLiveSwitch] = useState(null);

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: key === 'todayPnl' ? 'desc' : 'asc' };
    });
  };

  const handleRequestModeSwitch = (strategy, targetMode) => {
    if (targetMode === TRADING_MODE.LIVE && strategy.mode !== TRADING_MODE.LIVE) {
      setPendingLiveSwitch({ strategy, targetMode });
    } else {
      setStrategyMode(strategy.id, targetMode);
    }
  };

  const handleConfirmLiveSwitch = () => {
    if (pendingLiveSwitch?.strategy) {
      setStrategyMode(pendingLiveSwitch.strategy.id, TRADING_MODE.LIVE);
    }
    setPendingLiveSwitch(null);
  };

  const filteredAndSorted = useMemo(() => {
    const filtered = strategies.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (modeFilter !== 'ALL' && s.mode !== modeFilter) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      const dir = sortConfig.direction === 'asc' ? 1 : -1;
      if (sortConfig.key === 'todayPnl') {
        return (a.todayPnl - b.todayPnl) * dir;
      }
      if (sortConfig.key === 'status') {
        const orderA = STRATEGY_STATUS_META[a.status]?.sortOrder ?? 99;
        const orderB = STRATEGY_STATUS_META[b.status]?.sortOrder ?? 99;
        return (orderA - orderB) * dir;
      }
      return 0;
    });
  }, [strategies, statusFilter, modeFilter, sortConfig]);

  const runningCount = strategies.filter((s) => s.status === 'running').length;
  const pausedCount = strategies.filter((s) => s.status === 'paused').length;
  const errorCount = strategies.filter((s) => s.status === 'error').length;

  const columns = [
    {
      key: 'name',
      header: 'Strategy',
      render: (row) => (
        <div className="max-w-[195px]">
          <div className="font-semibold text-[#E6E9EF] leading-snug">{row.name}</div>
          <div className="text-[11px] text-[#9AA3B2] tabular-nums-mono mt-0.5">
            {row.id} · {row.timeframe}
          </div>
        </div>
      ),
    },
    {
      key: 'instruments',
      header: 'Instruments',
      render: (row) => (
        <div className="flex flex-wrap gap-1 max-w-[180px]">
          {row.instruments.map((inst) => (
            <span
              key={inst}
              className="px-1.5 py-0.5 rounded-[4px] bg-[#0E1116] border border-[#232833] text-[11px] text-[#E6E9EF] tabular-nums-mono whitespace-nowrap"
            >
              {inst}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (row) => (
        <div
          className="inline-flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <ModeBadge mode={row.mode} />
          <button
            type="button"
            onClick={() =>
              handleRequestModeSwitch(
                row,
                row.mode === TRADING_MODE.LIVE
                  ? TRADING_MODE.PAPER
                  : TRADING_MODE.LIVE
              )
            }
            className="min-h-[44px] px-2 rounded-[6px] text-[11px] font-medium text-[#4C8DFF] hover:bg-[#1A1F28] whitespace-nowrap transition-colors"
          >
            {row.mode === TRADING_MODE.LIVE ? 'Set Paper' : 'Set Live'}
          </button>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => (
        <div className="max-w-[190px]">
          <StatusBadge
            status={row.status}
            lossLimitStopped={row.lossLimitStopped}
            errorMessage={row.errorMessage}
            showErrorDetail
          />
        </div>
      ),
    },
    {
      key: 'allocatedCapital',
      header: 'Capital',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums-mono text-[#E6E9EF] whitespace-nowrap">
          {formatCurrency(row.allocatedCapital)}
        </span>
      ),
    },
    {
      key: 'todayPnl',
      header: "Today's P&L",
      align: 'right',
      sortable: true,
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
      render: (row) => (
        <StrategyActionsCell
          strategy={row}
          onOpenDetails={(strat) => setSelectedStrategyId(strat.id)}
        />
      ),
    },
  ];

  const emptyNode = (
    <EmptyState
      title="No matching strategies"
      description="Adjust status or mode filters to view configured trading strategies."
      action={
        <button
          type="button"
          onClick={() => {
            setStatusFilter('ALL');
            setModeFilter('ALL');
          }}
          className="min-h-[44px] px-4 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[13px] font-medium text-[#E6E9EF]"
        >
          Clear Filters
        </button>
      }
    />
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Strategies"
        subtitle="Control execution lifecycle, switch Paper/Live mode, and inspect engine parameters."
        lastUpdatedText={`Last updated ${formatTimeHMS(simulatedClockIso)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="px-2.5 py-1.5 rounded-[6px] bg-[#12161D] border border-[#232833] text-[#3DD68C] tabular-nums-mono">
              {runningCount} Running
            </span>
            <span className="px-2.5 py-1.5 rounded-[6px] bg-[#12161D] border border-[#232833] text-[#F5A524] tabular-nums-mono">
              {pausedCount} Paused
            </span>
            {errorCount > 0 && (
              <span className="px-2.5 py-1.5 rounded-[6px] bg-[#B3433D]/20 border border-[#FF7A6E]/50 text-[#FF7A6E] tabular-nums-mono">
                {errorCount} Error
              </span>
            )}
          </div>
        }
      />

      {/* Filter & Sort Controls */}
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="strat-status-filter"
              className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]"
            >
              Status
            </label>
            <select
              id="strat-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] text-[#E6E9EF]"
            >
              <option value="ALL">All Statuses</option>
              <option value="running">Running</option>
              <option value="paused">Paused</option>
              <option value="stopped">Stopped</option>
              <option value="error">Error</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="strat-mode-filter"
              className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]"
            >
              Mode
            </label>
            <select
              id="strat-mode-filter"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] text-[#E6E9EF]"
            >
              <option value="ALL">All Modes</option>
              <option value="live">LIVE Only</option>
              <option value="paper">PAPER Only</option>
            </select>
          </div>
        </div>

        <p className="text-[12px] text-[#9AA3B2]">
          Click any strategy or <strong className="text-[#E6E9EF]">Details</strong> to view parameters and recent trades.
        </p>
      </div>

      {/* Main Strategy List (Table on md+, Purpose-built Cards on <768px Mobile) */}
      <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden">
        <div className="hidden md:block">
          <DataTable
            columns={columns}
            rows={filteredAndSorted}
            rowKey="id"
            sortConfig={sortConfig}
            onSort={handleSort}
            selectedRowId={selectedStrategyId}
            onRowClick={(row) => setSelectedStrategyId(row.id)}
            emptyNode={emptyNode}
          />
        </div>

        <div className="md:hidden divide-y divide-[#232833]">
          {filteredAndSorted.length === 0 ? (
            emptyNode
          ) : (
            filteredAndSorted.map((row) => (
              <div
                key={row.id}
                onClick={() => setSelectedStrategyId(row.id)}
                className="p-3.5 space-y-3 active:bg-[#1A1F28]/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[14px] text-[#E6E9EF]">
                      {row.name}
                    </div>
                    <div className="text-[11px] text-[#9AA3B2] tabular-nums-mono mt-0.5">
                      {row.id} · {row.timeframe} · {row.instruments.join(', ')}
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ModeBadge mode={row.mode} />
                    <button
                      type="button"
                      onClick={() =>
                        handleRequestModeSwitch(
                          row,
                          row.mode === TRADING_MODE.LIVE
                            ? TRADING_MODE.PAPER
                            : TRADING_MODE.LIVE
                        )
                      }
                      className="min-h-[44px] px-2.5 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[11px] font-medium text-[#4C8DFF]"
                    >
                      {row.mode === TRADING_MODE.LIVE ? 'Paper' : 'Live'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <StatusBadge
                    status={row.status}
                    lossLimitStopped={row.lossLimitStopped}
                    errorMessage={row.errorMessage}
                    showErrorDetail
                  />
                  <div className="text-right shrink-0">
                    <div className="text-[10px] uppercase text-[#9AA3B2]">
                      Today&apos;s P&amp;L ({row.tradesToday} trd)
                    </div>
                    <PnLValue value={row.todayPnl} />
                  </div>
                </div>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#9AA3B2] tabular-nums-mono">
                    Cap: {formatCurrency(row.allocatedCapital)}
                  </span>
                  <StrategyActionsCell
                    strategy={row}
                    onOpenDetails={(strat) => setSelectedStrategyId(strat.id)}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <StrategyDetailDrawer
        strategyId={selectedStrategyId}
        onClose={() => setSelectedStrategyId(null)}
        onRequestModeSwitch={handleRequestModeSwitch}
      />

      <LiveModeConfirmDialog
        pendingSwitch={pendingLiveSwitch}
        onConfirm={handleConfirmLiveSwitch}
        onCancel={() => setPendingLiveSwitch(null)}
      />
    </div>
  );
}
