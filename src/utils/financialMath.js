import { REFERENCE_DATE } from '../constants/tradingConstants';
import { formatDateShort, formatTimeHMS } from './formatters';

/**
 * Calculates unrealized P&L for an open position taking LONG/SHORT direction into account.
 */
export function calculatePositionPnL(position) {
  if (!position) return 0;
  const qty = Number(position.qty) || 0;
  const avgPrice = Number(position.avgPrice) || 0;
  const ltp = Number(position.ltp) || 0;
  const side = String(position.side || 'BUY').toUpperCase();
  const isShort = side === 'SELL' || side === 'SHORT';
  const raw = isShort ? (avgPrice - ltp) * qty : (ltp - avgPrice) * qty;
  return Math.round(raw * 100) / 100;
}

/**
 * Estimates margin blocked by open positions (approx 22% span+exposure for derivatives/intraday).
 */
export function calculateUsedMargin(positions) {
  if (!Array.isArray(positions) || positions.length === 0) return 0;
  const totalNotional = positions.reduce((acc, pos) => {
    const qty = Number(pos.qty) || 0;
    const avgPrice = Number(pos.avgPrice) || 0;
    const marginRate = pos.marginRate || 0.22;
    return acc + avgPrice * qty * marginRate;
  }, 0);
  return Math.round(totalNotional * 100) / 100;
}

/**
 * Computes per-strategy today's P&L (today's realized trades + open position unrealized P&L)
 * and today's completed trade count.
 */
export function computeStrategyIntradayMetrics(strategies, positions, trades, referenceDate = REFERENCE_DATE) {
  return strategies.map((strategy) => {
    const todaysTrades = trades.filter(
      (t) => t.strategyId === strategy.id && String(t.exitTime || '').startsWith(referenceDate)
    );
    const realizedToday = todaysTrades.reduce((sum, t) => sum + (Number(t.pnl) || 0), 0);

    const strategyPositions = positions.filter((p) => p.strategyId === strategy.id);
    const unrealizedToday = strategyPositions.reduce(
      (sum, p) => sum + calculatePositionPnL(p),
      0
    );

    const todayPnl = Math.round((realizedToday + unrealizedToday) * 100) / 100;

    return {
      ...strategy,
      todayPnl,
      tradesToday: todaysTrades.length,
    };
  });
}

/**
 * Filters trades by a date range preset relative to REFERENCE_DATE ('2026-12-04').
 */
export function filterTradesByRange(trades, rangeId, referenceDate = REFERENCE_DATE) {
  if (!Array.isArray(trades)) return [];
  if (rangeId === 'all') return [...trades];

  const refEnd = new Date(`${referenceDate}T23:59:59`);
  if (rangeId === 'today') {
    return trades.filter((t) => String(t.exitTime || '').startsWith(referenceDate));
  }

  const daysMap = {
    '1w': 7,
    '1m': 30,
    '3m': 90,
    '1y': 365,
  };
  const days = daysMap[rangeId] || 30;
  const cutoff = new Date(refEnd.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  cutoff.setHours(0, 0, 0, 0);

  return trades.filter((t) => {
    const exit = new Date(t.exitTime);
    return exit >= cutoff && exit <= refEnd;
  });
}

/**
 * Reconciled Performance Equity Curve & Daily/Trade P&L series builder.
 *
 * Accounting Model:
 * - `sessionOpeningCapital` (`account.capital`, ₹25,00,000.00) represents settled session opening capital
 *   at `referenceDate` 09:15 IST (all completed trades prior to `referenceDate` are already settled in it).
 * - `currentRealizedEquity` = `sessionOpeningCapital + todayRealizedPnl`.
 * - For any range ending at the current session (`today`, `1w`, `1m`, `3m`, `1y`, `all`),
 *   `startingEquity = currentRealizedEquity - rangeNetPnl`, ensuring:
 *     1. Every range starts with an explicit pre-trade baseline anchor (`startingEquity`).
 *     2. Chronological accumulation of `rangeTrades` ends at the exact same `currentRealizedEquity`.
 *     3. Yesterday's closing equity on multi-day ranges equals `sessionOpeningCapital` (`Today` 09:15 open).
 */
export function buildPerformanceChartData({
  allTrades = [],
  rangeTrades = [],
  rangeId = '1m',
  sessionOpeningCapital = 2500000,
  referenceDate = REFERENCE_DATE,
} = {}) {
  const baseCapital = Number(sessionOpeningCapital) || 0;
  const safeAllTrades = Array.isArray(allTrades) ? allTrades : [];
  const safeRangeTrades = Array.isArray(rangeTrades) ? rangeTrades : [];

  const sessionRealizedPnl = Math.round(
    safeAllTrades
      .filter((t) => String(t?.exitTime || '').slice(0, 10) >= referenceDate)
      .reduce((sum, t) => sum + (Number(t?.pnl) || 0), 0) * 100
  ) / 100;

  const currentRealizedEquity = Math.round((baseCapital + sessionRealizedPnl) * 100) / 100;

  if (safeRangeTrades.length === 0) {
    return {
      startingEquity: currentRealizedEquity,
      endingEquity: currentRealizedEquity,
      currentRealizedEquity,
      netPnl: 0,
      maxDrawdown: 0,
      equityPoints: [],
      pnlBars: [],
    };
  }

  const sorted = [...safeRangeTrades].sort(
    (a, b) => new Date(a.exitTime).getTime() - new Date(b.exitTime).getTime()
  );

  const rangeNetPnl = Math.round(
    sorted.reduce((sum, t) => sum + (Number(t?.pnl) || 0), 0) * 100
  ) / 100;

  const startingEquity = Math.round((currentRealizedEquity - rangeNetPnl) * 100) / 100;

  let equityPoints = [];
  let pnlBars = [];

  if (rangeId === 'today') {
    let running = startingEquity;
    const tradePoints = sorted.map((tr) => {
      const pnl = Math.round((Number(tr.pnl) || 0) * 100) / 100;
      running = Math.round((running + pnl) * 100) / 100;
      const tLabel = formatTimeHMS(tr.exitTime).slice(0, 5);
      return {
        axisLabel: tLabel,
        label: `${tLabel} · ${tr.symbol}`,
        equity: running,
        stepPnl: pnl,
        pnl,
        isBaseline: false,
      };
    });

    equityPoints = [
      {
        axisLabel: '09:15',
        label: 'Session Open (09:15)',
        equity: startingEquity,
        stepPnl: 0,
        pnl: 0,
        isBaseline: true,
      },
      ...tradePoints,
    ];
    pnlBars = tradePoints;
  } else {
    const byDay = new Map();
    for (const tr of sorted) {
      const day = String(tr.exitTime || '').slice(0, 10);
      if (!day) continue;
      const prev = byDay.get(day) || { date: day, pnl: 0, count: 0 };
      prev.pnl = Math.round((prev.pnl + (Number(tr.pnl) || 0)) * 100) / 100;
      prev.count += 1;
      byDay.set(day, prev);
    }

    const dailyEntries = Array.from(byDay.values());
    const firstDayDate = new Date(`${dailyEntries[0].date}T00:00:00`);
    const baselineDateObj = new Date(firstDayDate.getTime() - 24 * 60 * 60 * 1000);
    const baselineIso = `${baselineDateObj.getFullYear()}-${String(
      baselineDateObj.getMonth() + 1
    ).padStart(2, '0')}-${String(baselineDateObj.getDate()).padStart(2, '0')}`;

    let running = startingEquity;
    const dayPoints = dailyEntries.map((d) => {
      running = Math.round((running + d.pnl) * 100) / 100;
      return {
        axisLabel: formatDateShort(d.date),
        label: `${d.date} (${d.count} trade${d.count > 1 ? 's' : ''})`,
        equity: running,
        stepPnl: d.pnl,
        pnl: d.pnl,
        isBaseline: false,
      };
    });

    equityPoints = [
      {
        axisLabel: formatDateShort(baselineIso),
        label: `Opening Balance (${baselineIso})`,
        equity: startingEquity,
        stepPnl: 0,
        pnl: 0,
        isBaseline: true,
      },
      ...dayPoints,
    ];
    pnlBars = dayPoints;
  }

  let peak = startingEquity;
  let maxDrawdown = 0;
  for (const pt of equityPoints) {
    if (pt.equity > peak) peak = pt.equity;
    const dd = Math.round((pt.equity - peak) * 100) / 100;
    if (dd < maxDrawdown) maxDrawdown = dd;
  }

  const endingEquity =
    equityPoints.length > 0
      ? equityPoints[equityPoints.length - 1].equity
      : startingEquity;

  return {
    startingEquity,
    endingEquity,
    currentRealizedEquity,
    netPnl: rangeNetPnl,
    maxDrawdown,
    equityPoints,
    pnlBars,
  };
}

/**
 * Computes per-strategy performance metrics (Total P&L, Trades, Win Rate, Avg Win, Avg Loss, Max Drawdown)
 * strictly from completed trade history.
 */
export function calculateStrategyPerformanceStats(strategies, trades) {
  return strategies.map((strategy) => {
    const stratTrades = trades
      .filter((t) => t.strategyId === strategy.id)
      .sort((a, b) => new Date(a.exitTime).getTime() - new Date(b.exitTime).getTime());

    const count = stratTrades.length;
    if (count === 0) {
      return {
        strategyId: strategy.id,
        strategyName: strategy.name,
        mode: strategy.mode,
        status: strategy.status,
        totalPnl: 0,
        trades: 0,
        winRate: 0,
        avgWin: 0,
        avgLoss: 0,
        maxDrawdown: 0,
      };
    }

    let totalPnl = 0;
    const wins = [];
    const losses = [];
    let cumulative = 0;
    let peak = 0;
    let maxDrawdown = 0;

    for (const tr of stratTrades) {
      const pnl = Number(tr.pnl) || 0;
      totalPnl += pnl;
      if (pnl > 0) {
        wins.push(pnl);
      } else if (pnl < 0) {
        losses.push(pnl);
      }
      cumulative += pnl;
      if (cumulative > peak) peak = cumulative;
      const dd = cumulative - peak;
      if (dd < maxDrawdown) maxDrawdown = dd;
    }

    const winRate = (wins.length / count) * 100;
    const avgWin = wins.length > 0 ? wins.reduce((a, b) => a + b, 0) / wins.length : 0;
    const avgLoss = losses.length > 0 ? losses.reduce((a, b) => a + b, 0) / losses.length : 0;

    return {
      strategyId: strategy.id,
      strategyName: strategy.name,
      mode: strategy.mode,
      status: strategy.status,
      totalPnl: Math.round(totalPnl * 100) / 100,
      trades: count,
      winRate: Math.round(winRate * 10) / 10,
      avgWin: Math.round(avgWin * 100) / 100,
      avgLoss: Math.round(avgLoss * 100) / 100,
      maxDrawdown: Math.round(maxDrawdown * 100) / 100,
    };
  });
}
