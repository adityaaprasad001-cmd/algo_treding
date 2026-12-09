import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { REFERENCE_DATE } from '../../constants/tradingConstants';
import { useTradingStore } from '../../store/useTradingStore';
import { PageHeader } from '../../components/common/PageHeader';
import { TableFilters } from '../../components/common/TableFilters';
import { DataTable } from '../../components/common/DataTable';
import { PnLValue } from '../../components/common/PnLValue';
import { ModeBadge } from '../../components/common/ModeBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingState } from '../../components/common/LoadingState';
import { downloadCsvFile } from '../../utils/csvExport';
import {
  formatDateTimeCompact,
  formatPrice,
  formatSignedPnL,
  formatTimeHMS,
} from '../../utils/formatters';

export function TradeLogPage() {
  const trades = useTradingStore((s) => s.trades);
  const strategies = useTradingStore((s) => s.strategies);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);
  const pushToast = useTradingStore((s) => s.pushToast);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [strategyFilter, setStrategyFilter] = useState('ALL');
  const [symbolQuery, setSymbolQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('ALL'); // 'ALL' | 'PROFIT' | 'LOSS'
  const [isInitialHydrating, setIsInitialHydrating] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsInitialHydrating(false), 160);
    return () => clearTimeout(timer);
  }, []);

  const strategyMap = useMemo(
    () => Object.fromEntries(strategies.map((s) => [s.id, s])),
    [strategies]
  );

  const uniqueSymbols = useMemo(() => {
    const set = new Set(trades.map((t) => t.symbol));
    return Array.from(set).sort();
  }, [trades]);

  const hasActiveFilters =
    dateFrom !== '' ||
    dateTo !== '' ||
    strategyFilter !== 'ALL' ||
    symbolQuery.trim() !== '' ||
    outcomeFilter !== 'ALL';

  const resetFilters = () => {
    setDateFrom('');
    setDateTo('');
    setStrategyFilter('ALL');
    setSymbolQuery('');
    setOutcomeFilter('ALL');
  };

  const filteredTrades = useMemo(() => {
    return [...trades]
      .filter((trade) => {
        const tradeDate = String(trade.exitTime || '').slice(0, 10);
        if (dateFrom && tradeDate < dateFrom) return false;
        if (dateTo && tradeDate > dateTo) return false;
        if (strategyFilter !== 'ALL' && trade.strategyId !== strategyFilter) {
          return false;
        }
        if (
          symbolQuery.trim() &&
          !trade.symbol.toLowerCase().includes(symbolQuery.trim().toLowerCase())
        ) {
          return false;
        }
        if (outcomeFilter === 'PROFIT' && !(Number(trade.pnl) > 0)) return false;
        if (outcomeFilter === 'LOSS' && !(Number(trade.pnl) < 0)) return false;
        return true;
      })
      .sort(
        (a, b) => new Date(b.exitTime).getTime() - new Date(a.exitTime).getTime()
      );
  }, [trades, dateFrom, dateTo, strategyFilter, symbolQuery, outcomeFilter]);

  const totalFilteredPnl = useMemo(
    () =>
      Math.round(
        filteredTrades.reduce((sum, t) => sum + (Number(t.pnl) || 0), 0) * 100
      ) / 100,
    [filteredTrades]
  );

  const handleExportCsv = () => {
    const headers = [
      { key: 'id', label: 'Trade ID' },
      { key: 'dateTime', label: 'Date/Time' },
      { key: 'strategy', label: 'Strategy' },
      { key: 'symbol', label: 'Symbol' },
      { key: 'side', label: 'Side' },
      { key: 'qty', label: 'Quantity' },
      { key: 'entryPrice', label: 'Entry Price' },
      { key: 'exitPrice', label: 'Exit Price' },
      { key: 'pnl', label: 'P&L' },
    ];

    const exportRows = filteredTrades.map((t) => ({
      id: t.id,
      dateTime: formatDateTimeCompact(t.exitTime),
      strategy: strategyMap[t.strategyId]?.name || t.strategyId,
      symbol: t.symbol,
      side: t.side,
      qty: t.qty,
      entryPrice: Number(t.entryPrice).toFixed(2),
      exitPrice: Number(t.exitPrice).toFixed(2),
      pnl: formatSignedPnL(t.pnl),
    }));

    const filename = `algo-control-trade-log-${REFERENCE_DATE}.csv`;
    downloadCsvFile(filename, headers, exportRows);

    pushToast({
      type: 'success',
      title: 'CSV Export Generated',
      message: `Exported ${exportRows.length} filtered trade record(s) to ${filename}.`,
    });
  };

  const columns = [
    {
      key: 'id',
      header: 'Trade ID',
      render: (t) => (
        <span className="tabular-nums-mono text-[13px] font-medium text-[#E6E9EF] whitespace-nowrap">
          {t.id}
        </span>
      ),
    },
    {
      key: 'exitTime',
      header: 'Date/Time',
      render: (t) => (
        <div className="tabular-nums-mono whitespace-nowrap">
          <div className="text-[13px] text-[#E6E9EF]">
            {formatDateTimeCompact(t.exitTime)}
          </div>
          <div className="text-[11px] text-[#9AA3B2]">
            Entry: {formatTimeHMS(t.entryTime)}
          </div>
        </div>
      ),
    },
    {
      key: 'strategy',
      header: 'Strategy',
      render: (t) => {
        const strat = strategyMap[t.strategyId];
        return (
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] text-[#E6E9EF] truncate max-w-[165px]">
              {strat ? strat.name : t.strategyId}
            </span>
            {strat && <ModeBadge mode={strat.mode} />}
          </div>
        );
      },
    },
    {
      key: 'symbol',
      header: 'Symbol',
      render: (t) => (
        <span className="font-semibold text-[#E6E9EF] tabular-nums-mono whitespace-nowrap">
          {t.symbol}
        </span>
      ),
    },
    {
      key: 'side',
      header: 'Side',
      render: (t) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold uppercase tracking-[0.04em] ${
            t.side === 'BUY'
              ? 'bg-[#1F7A52]/25 text-[#3DD68C] border border-[#3DD68C]/40'
              : 'bg-[#B3433D]/25 text-[#FF7A6E] border border-[#FF7A6E]/40'
          }`}
        >
          {t.side}
        </span>
      ),
    },
    {
      key: 'qty',
      header: 'Quantity',
      align: 'right',
      render: (t) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">{t.qty}</span>
      ),
    },
    {
      key: 'entryPrice',
      header: 'Entry Price',
      align: 'right',
      render: (t) => (
        <span className="tabular-nums-mono text-[#9AA3B2]">
          ₹{formatPrice(t.entryPrice)}
        </span>
      ),
    },
    {
      key: 'exitPrice',
      header: 'Exit Price',
      align: 'right',
      render: (t) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">
          ₹{formatPrice(t.exitPrice)}
        </span>
      ),
    },
    {
      key: 'pnl',
      header: 'P&L',
      align: 'right',
      render: (t) => <PnLValue value={t.pnl} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Trade Log"
        subtitle="Audit historical and intraday completed trades across strategies with filtered CSV export."
        lastUpdatedText={`Last updated ${formatTimeHMS(simulatedClockIso)}`}
        actions={
          <button
            type="button"
            disabled={filteredTrades.length === 0}
            onClick={handleExportCsv}
            className={`min-h-[44px] px-4 rounded-[8px] border text-[13px] font-semibold inline-flex items-center gap-2 transition-colors ${
              filteredTrades.length > 0
                ? 'border-[#4C8DFF] bg-[#4C8DFF] hover:bg-[#649CFF] text-[#0E1116]'
                : 'border-[#232833] bg-[#12161D] text-[#9AA3B2]/50 cursor-not-allowed'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Export CSV ({filteredTrades.length})</span>
          </button>
        }
      />

      {/* Filter Bar */}
      <TableFilters hasActiveFilters={hasActiveFilters} onReset={resetFilters}>
        <div className="flex flex-col gap-1">
          <label
            htmlFor="trade-date-from"
            className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]"
          >
            From Date
          </label>
          <input
            id="trade-date-from"
            type="date"
            max={REFERENCE_DATE}
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] text-[#E6E9EF] tabular-nums-mono"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="trade-date-to"
            className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]"
          >
            To Date
          </label>
          <input
            id="trade-date-to"
            type="date"
            max={REFERENCE_DATE}
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] text-[#E6E9EF] tabular-nums-mono"
          />
        </div>

        <div className="flex flex-col gap-1 min-w-[190px]">
          <label
            htmlFor="trade-strategy-filter"
            className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]"
          >
            Strategy
          </label>
          <select
            id="trade-strategy-filter"
            value={strategyFilter}
            onChange={(e) => setStrategyFilter(e.target.value)}
            className="min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] text-[#E6E9EF]"
          >
            <option value="ALL">All Strategies</option>
            {strategies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1 min-w-[170px]">
          <label
            htmlFor="trade-symbol-filter"
            className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]"
          >
            Symbol
          </label>
          <input
            id="trade-symbol-filter"
            type="text"
            list="trade-symbols-datalist"
            placeholder="e.g. NIFTY, RELIANCE"
            value={symbolQuery}
            onChange={(e) => setSymbolQuery(e.target.value)}
            className="min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] text-[#E6E9EF]"
          />
          <datalist id="trade-symbols-datalist">
            {uniqueSymbols.map((sym) => (
              <option key={sym} value={sym} />
            ))}
          </datalist>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]">
            P&amp;L Outcome
          </span>
          <div className="inline-flex rounded-[8px] border border-[#232833] bg-[#0E1116] p-0.5">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'PROFIT', label: 'Profit only' },
              { id: 'LOSS', label: 'Loss only' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOutcomeFilter(opt.id)}
                className={`min-h-[44px] px-3 rounded-[6px] text-[12px] font-medium transition-colors ${
                  outcomeFilter === opt.id
                    ? 'bg-[#1A1F28] text-[#E6E9EF] border border-[#4C8DFF]/40'
                    : 'text-[#9AA3B2] hover:text-[#E6E9EF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </TableFilters>

      {/* Filtered Summary Strip */}
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <span className="text-[#9AA3B2]">
          Showing <strong className="text-[#E6E9EF] tabular-nums-mono">{filteredTrades.length}</strong> of{' '}
          <strong className="text-[#E6E9EF] tabular-nums-mono">{trades.length}</strong> completed trades
        </span>
        <div className="inline-flex items-center gap-2">
          <span className="text-[#9AA3B2]">Filtered Realized P&amp;L:</span>
          <PnLValue value={totalFilteredPnl} />
        </div>
      </div>

      {/* Table */}
      <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden">
        {isInitialHydrating ? (
          <LoadingState label="Loading historical trade ledger…" rows={6} />
        ) : trades.length === 0 ? (
          <EmptyState
            title="Trade log is empty"
            description="Completed strategy trades will appear here automatically once positions are closed."
          />
        ) : (
          <DataTable
            columns={columns}
            rows={filteredTrades}
            rowKey="id"
            emptyNode={
              <EmptyState
                title="No trades match current filters"
                description="No historical trades matched your selected date range, strategy, symbol, or outcome criteria."
                action={
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[44px] px-4 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[13px] font-medium text-[#E6E9EF]"
                  >
                    Reset Filters
                  </button>
                }
              />
            }
          />
        )}
      </section>
    </div>
  );
}
