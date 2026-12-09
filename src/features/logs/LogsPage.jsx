import React, { useMemo, useState } from 'react';
import { LOG_LEVEL } from '../../constants/tradingConstants';
import { useTradingStore } from '../../store/useTradingStore';
import { PageHeader } from '../../components/common/PageHeader';
import { TableFilters } from '../../components/common/TableFilters';
import { DataTable } from '../../components/common/DataTable';
import { EmptyState } from '../../components/common/EmptyState';
import { formatDateTimeCompact, formatTimeHMS } from '../../utils/formatters';

function LogLevelBadge({ level }) {
  if (level === LOG_LEVEL.ERROR) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#B3433D]/25 border border-[#FF7A6E]/50 text-[#FF7A6E] text-[11px] font-semibold uppercase tracking-[0.04em]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A6E]" />
        <span>ERROR</span>
      </span>
    );
  }
  if (level === LOG_LEVEL.WARNING) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#F5A524]/15 border border-[#F5A524]/50 text-[#F5A524] text-[11px] font-semibold uppercase tracking-[0.04em]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#F5A524]" />
        <span>WARNING</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#1A1F28] border border-[#232833] text-[#9AA3B2] text-[11px] font-semibold uppercase tracking-[0.04em]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#4C8DFF]" />
      <span>INFO</span>
    </span>
  );
}

export function LogsPage() {
  const logs = useTradingStore((s) => s.logs);
  const strategies = useTradingStore((s) => s.strategies);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);

  const [levelFilter, setLevelFilter] = useState('ALL');
  const [strategyFilter, setStrategyFilter] = useState('ALL');

  const strategyMap = useMemo(
    () => Object.fromEntries(strategies.map((s) => [s.id, s.name])),
    [strategies]
  );

  const hasFilters = levelFilter !== 'ALL' || strategyFilter !== 'ALL';

  const filteredLogs = useMemo(() => {
    return [...logs]
      .filter((entry) => {
        if (levelFilter !== 'ALL' && entry.level !== levelFilter) return false;
        if (strategyFilter !== 'ALL' && entry.strategyId !== strategyFilter) return false;
        return true;
      })
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  }, [logs, levelFilter, strategyFilter]);

  const columns = [
    {
      key: 'time',
      header: 'Timestamp',
      render: (row) => (
        <span className="tabular-nums-mono text-[13px] text-[#9AA3B2] whitespace-nowrap">
          {formatDateTimeCompact(row.time)}
        </span>
      ),
    },
    {
      key: 'level',
      header: 'Level',
      render: (row) => <LogLevelBadge level={row.level} />,
    },
    {
      key: 'strategyId',
      header: 'Strategy',
      render: (row) => (
        <div className="min-w-[160px]">
          <span className="text-[13px] font-medium text-[#E6E9EF]">
            {row.strategyId === 'SYSTEM'
              ? 'System / Risk Engine'
              : strategyMap[row.strategyId] || row.strategyId}
          </span>
          {row.strategyId !== 'SYSTEM' && (
            <span className="ml-2 text-[11px] text-[#9AA3B2] tabular-nums-mono">
              ({row.strategyId})
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'message',
      header: 'Message',
      render: (row) => (
        <span className="text-[13px] text-[#E6E9EF] leading-[19px]">
          {row.message}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Logs"
        subtitle="Audit trail of operator actions, strategy transitions, order rejections, risk changes, and emergency events."
        lastUpdatedText={`Last updated ${formatTimeHMS(simulatedClockIso)}`}
        actions={
          <div className="text-[12px] text-[#9AA3B2] tabular-nums-mono">
            {filteredLogs.length} / {logs.length} events (newest first)
          </div>
        }
      />

      <TableFilters
        hasActiveFilters={hasFilters}
        onReset={() => {
          setLevelFilter('ALL');
          setStrategyFilter('ALL');
        }}
      >
        <div className="flex flex-col gap-1 min-w-[160px]">
          <label
            htmlFor="logs-level-filter"
            className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]"
          >
            Level
          </label>
          <select
            id="logs-level-filter"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] text-[#E6E9EF]"
          >
            <option value="ALL">All Levels</option>
            <option value={LOG_LEVEL.INFO}>INFO</option>
            <option value={LOG_LEVEL.WARNING}>WARNING</option>
            <option value={LOG_LEVEL.ERROR}>ERROR</option>
          </select>
        </div>

        <div className="flex flex-col gap-1 min-w-[220px]">
          <label
            htmlFor="logs-strategy-filter"
            className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]"
          >
            Strategy
          </label>
          <select
            id="logs-strategy-filter"
            value={strategyFilter}
            onChange={(e) => setStrategyFilter(e.target.value)}
            className="min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] text-[#E6E9EF]"
          >
            <option value="ALL">All Sources &amp; Strategies</option>
            <option value="SYSTEM">System / Risk Engine</option>
            {strategies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.id})
              </option>
            ))}
          </select>
        </div>
      </TableFilters>

      <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden">
        <DataTable
          columns={columns}
          rows={filteredLogs}
          rowKey="id"
          emptyNode={
            <EmptyState
              title="No matching log events"
              description="Adjust level or strategy filters to view recorded audit events."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setLevelFilter('ALL');
                    setStrategyFilter('ALL');
                  }}
                  className="min-h-[44px] px-4 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[13px] font-medium text-[#E6E9EF]"
                >
                  Clear Filters
                </button>
              }
            />
          }
        />
      </section>
    </div>
  );
}
