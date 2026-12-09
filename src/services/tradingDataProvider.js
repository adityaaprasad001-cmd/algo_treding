import {
  INITIAL_ACCOUNT_BASE,
  INITIAL_LOGS,
  INITIAL_ORDERS,
  INITIAL_POSITIONS,
  INITIAL_RISK_SETTINGS,
  INITIAL_STRATEGIES,
  INITIAL_TRADES,
  buildInitialIntradaySeries,
} from '../data/initialMockData';
import { REFERENCE_DATE, TRADING_MODE } from '../constants/tradingConstants';
import {
  calculateUsedMargin,
  computeStrategyIntradayMetrics,
} from '../utils/financialMath';

/**
 * Phase 1 Data Provider abstraction.
 * Keeps data hydration and command contract decoupled from React components
 * so Phase 2 can swap in REST / WebSocket broker-engine adapters cleanly.
 */
export const tradingDataProvider = {
  getInitialSnapshot() {
    const positions = INITIAL_POSITIONS.map((p) => ({ ...p }));
    const trades = INITIAL_TRADES.map((t) => ({ ...t }));
    const strategies = computeStrategyIntradayMetrics(
      INITIAL_STRATEGIES.map((s) => ({ ...s })),
      positions,
      trades,
      REFERENCE_DATE
    );

    const todayPnl = Math.round(
      strategies.reduce((sum, s) => sum + s.todayPnl, 0) * 100
    ) / 100;
    const usedMargin = calculateUsedMargin(positions);
    const availableMargin = Math.round((INITIAL_ACCOUNT_BASE.capital - usedMargin) * 100) / 100;
    const hasLive = strategies.some((s) => s.mode === TRADING_MODE.LIVE);

    const account = {
      ...INITIAL_ACCOUNT_BASE,
      usedMargin,
      availableMargin,
      todayPnl,
      mode: hasLive ? TRADING_MODE.LIVE : TRADING_MODE.PAPER,
    };

    return {
      account,
      strategies,
      positions,
      orders: INITIAL_ORDERS.map((o) => ({ ...o })),
      trades,
      riskSettings: { ...INITIAL_RISK_SETTINGS },
      logs: INITIAL_LOGS.map((l) => ({ ...l })),
      intradaySeries: buildInitialIntradaySeries(todayPnl),
      simulatedClockIso: `${REFERENCE_DATE}T14:18:24`,
    };
  },
};
