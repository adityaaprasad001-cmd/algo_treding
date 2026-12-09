import { create } from 'zustand';
import {
  LOG_LEVEL,
  ORDER_STATUS,
  REFERENCE_DATE,
  STALE_DATA_THRESHOLD_MS,
  STRATEGY_STATUS,
  TRADING_MODE,
} from '../constants/tradingConstants';
import { tradingDataProvider } from '../services/tradingDataProvider';
import { riskValidationService } from '../services/riskValidationService';
import { prependLogEvent } from '../services/loggingService';
import {
  advanceSimulatedClock,
  computeNextSimulatedPositions,
} from '../simulation/simulationEngine';
import {
  calculatePositionPnL,
  calculateUsedMargin,
  computeStrategyIntradayMetrics,
} from '../utils/financialMath';
import { formatCurrency, formatSignedPnL, formatTimeHMS } from '../utils/formatters';

let orderSeq = 9050;
let tradeSeq = 2410;
let posSeq = 110;
let toastSeq = 1;
const activeToastTimers = new Map();

function clearAllToastTimers() {
  for (const timerId of activeToastTimers.values()) {
    clearTimeout(timerId);
  }
  activeToastTimers.clear();
}

function recomputeDerivedState({
  account,
  strategies,
  positions,
  trades,
  intradaySeries,
  simulatedClockIso,
}) {
  const updatedStrategies = computeStrategyIntradayMetrics(
    strategies,
    positions,
    trades,
    REFERENCE_DATE
  );
  const todayPnl =
    Math.round(updatedStrategies.reduce((sum, s) => sum + s.todayPnl, 0) * 100) / 100;
  const usedMargin = calculateUsedMargin(positions);
  const availableMargin = Math.round((account.capital - usedMargin) * 100) / 100;
  const hasLive = updatedStrategies.some((s) => s.mode === TRADING_MODE.LIVE);

  const hhmm = formatTimeHMS(simulatedClockIso).slice(0, 5);
  let nextSeries = Array.isArray(intradaySeries) ? [...intradaySeries] : [];
  if (nextSeries.length === 0) {
    nextSeries = [{ time: '09:15', pnl: 0 }, { time: hhmm, pnl: todayPnl }];
  } else {
    const last = nextSeries[nextSeries.length - 1];
    if (last.time === hhmm) {
      nextSeries[nextSeries.length - 1] = { time: hhmm, pnl: todayPnl };
    } else {
      nextSeries.push({ time: hhmm, pnl: todayPnl });
    }
  }

  return {
    strategies: updatedStrategies,
    intradaySeries: nextSeries,
    account: {
      ...account,
      usedMargin,
      availableMargin,
      todayPnl,
      mode: hasLive ? TRADING_MODE.LIVE : TRADING_MODE.PAPER,
    },
  };
}

const initialSnapshot = tradingDataProvider.getInitialSnapshot();

export const useTradingStore = create((set, get) => ({
  ...initialSnapshot,
  tickCounter: 0,
  lastUpdatedWallMs: Date.now(),
  feedPaused: false,
  isStaleData: false,
  staleSeconds: 0,
  dailyLossLimitBreached: false,
  killSwitchBanner: null,
  killDialogOpen: false,
  toasts: [],

  pushToast: ({ type = 'info', title, message }) => {
    const id = `TOAST-${toastSeq++}`;
    set((state) => {
      const combined = [{ id, type, title, message }, ...state.toasts];
      const kept = combined.slice(0, 3);
      for (const evicted of combined.slice(3)) {
        const evictedTimer = activeToastTimers.get(evicted.id);
        if (evictedTimer !== undefined) {
          clearTimeout(evictedTimer);
          activeToastTimers.delete(evicted.id);
        }
      }
      return { toasts: kept };
    });
    const timerId = setTimeout(() => {
      activeToastTimers.delete(id);
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3800);
    activeToastTimers.set(id, timerId);
    return id;
  },

  dismissToast: (id) => {
    const timerId = activeToastTimers.get(id);
    if (timerId !== undefined) {
      clearTimeout(timerId);
      activeToastTimers.delete(id);
    }
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  clearAllToasts: () => {
    clearAllToastTimers();
    set({ toasts: [] });
  },

  openKillDialog: () => set({ killDialogOpen: true }),
  closeKillDialog: () => set({ killDialogOpen: false }),
  dismissKillBanner: () => set({ killSwitchBanner: null }),

  tickSimulation: () => {
    const state = get();
    const nowMs = Date.now();

    // If feed is paused or broker disconnected, do not update market prices; check stale threshold (>=5s)
    if (state.feedPaused || !state.account.brokerConnected || !state.account.marketOpen) {
      const elapsedMs = nowMs - state.lastUpdatedWallMs;
      const isStale = elapsedMs >= STALE_DATA_THRESHOLD_MS;
      const staleSeconds = Math.floor(elapsedMs / 1000);
      if (isStale !== state.isStaleData || staleSeconds !== state.staleSeconds) {
        set({ isStaleData: isStale, staleSeconds });
      }
      return;
    }

    const nextTick = state.tickCounter + 1;
    const nextClockIso = advanceSimulatedClock(state.simulatedClockIso, 1);
    const nextPositions = computeNextSimulatedPositions(
      state.positions,
      state.strategies,
      nextTick
    );

    const derived = recomputeDerivedState({
      account: state.account,
      strategies: state.strategies,
      positions: nextPositions,
      trades: state.trades,
      intradaySeries: state.intradaySeries,
      simulatedClockIso: nextClockIso,
    });

    let finalStrategies = derived.strategies;
    let nextLogs = state.logs;
    let nextDailyBreached = state.dailyLossLimitBreached;

    // Centralized risk check on every tick: Daily Loss Limit
    const breachedNow = riskValidationService.isDailyLossLimitBreached(
      derived.account.todayPnl,
      state.riskSettings
    );

    if (breachedNow && !state.dailyLossLimitBreached) {
      nextDailyBreached = true;
      finalStrategies = finalStrategies.map((s) =>
        s.status === STRATEGY_STATUS.ERROR
          ? { ...s, lossLimitStopped: true }
          : { ...s, status: STRATEGY_STATUS.STOPPED, lossLimitStopped: true }
      );
      const logResult = prependLogEvent(nextLogs, {
        timeIso: nextClockIso,
        level: LOG_LEVEL.ERROR,
        strategyId: 'SYSTEM',
        message: `Daily loss limit breached (${formatSignedPnL(derived.account.todayPnl)} vs -${formatCurrency(state.riskSettings.dailyLossLimit)} limit). All active strategies stopped for the day.`,
      });
      nextLogs = logResult.logs;
      get().pushToast({
        type: 'error',
        title: 'Daily Loss Limit Breached',
        message: `Today's P&L hit ${formatSignedPnL(derived.account.todayPnl)}. All strategies stopped and Start disabled for today.`,
      });
    }

    set({
      tickCounter: nextTick,
      simulatedClockIso: nextClockIso,
      lastUpdatedWallMs: nowMs,
      isStaleData: false,
      staleSeconds: 0,
      positions: nextPositions,
      strategies: finalStrategies,
      account: derived.account,
      intradaySeries: derived.intradaySeries,
      logs: nextLogs,
      dailyLossLimitBreached: nextDailyBreached,
    });
  },

  startStrategy: (strategyId) => {
    const state = get();
    const strategy = state.strategies.find((s) => s.id === strategyId);
    if (!strategy) return false;

    const check = riskValidationService.canStartStrategy(strategy, {
      brokerConnected: state.account.brokerConnected,
      dailyLossBreached: state.dailyLossLimitBreached,
    });

    if (!check.allowed) {
      get().pushToast({
        type: 'error',
        title: 'Cannot Start Strategy',
        message: check.reason,
      });
      return false;
    }

    const nextStrategies = state.strategies.map((s) =>
      s.id === strategyId
        ? { ...s, status: STRATEGY_STATUS.RUNNING, lossLimitStopped: false }
        : s
    );

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId,
      message: `Strategy "${strategy.name}" started in ${strategy.mode.toUpperCase()} mode.`,
    });

    set({ strategies: nextStrategies, logs });
    get().pushToast({
      type: 'success',
      title: 'Strategy Running',
      message: `${strategy.name} is now Running (${strategy.mode.toUpperCase()}).`,
    });
    return true;
  },

  pauseStrategy: (strategyId) => {
    const state = get();
    const strategy = state.strategies.find((s) => s.id === strategyId);
    if (!strategy || strategy.status !== STRATEGY_STATUS.RUNNING) return;

    const nextStrategies = state.strategies.map((s) =>
      s.id === strategyId ? { ...s, status: STRATEGY_STATUS.PAUSED } : s
    );

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId,
      message: `Strategy "${strategy.name}" paused by operator.`,
    });

    set({ strategies: nextStrategies, logs });
    get().pushToast({
      type: 'warning',
      title: 'Strategy Paused',
      message: `${strategy.name} new signal entries paused.`,
    });
  },

  stopStrategy: (strategyId) => {
    const state = get();
    const strategy = state.strategies.find((s) => s.id === strategyId);
    if (!strategy) return;

    const nextStrategies = state.strategies.map((s) =>
      s.id === strategyId ? { ...s, status: STRATEGY_STATUS.STOPPED } : s
    );

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId,
      message: `Strategy "${strategy.name}" stopped by operator.`,
    });

    set({ strategies: nextStrategies, logs });
    get().pushToast({
      type: 'info',
      title: 'Strategy Stopped',
      message: `${strategy.name} has been stopped.`,
    });
  },

  acknowledgeStrategyError: (strategyId) => {
    const state = get();
    const strategy = state.strategies.find((s) => s.id === strategyId);
    if (!strategy || strategy.status !== STRATEGY_STATUS.ERROR) return;

    const prevError = strategy.errorMessage;
    const nextStrategies = state.strategies.map((s) =>
      s.id === strategyId
        ? {
            ...s,
            status: STRATEGY_STATUS.STOPPED,
            errorMessage: null,
          }
        : s
    );

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId,
      message: `Error acknowledged on "${strategy.name}" (${prevError || 'fault cleared'}). Status set to Stopped.`,
    });

    set({ strategies: nextStrategies, logs });
    get().pushToast({
      type: 'success',
      title: 'Error Acknowledged',
      message: `${strategy.name} fault cleared and set to Stopped. You may start it when ready.`,
    });
  },

  setStrategyMode: (strategyId, nextMode) => {
    const state = get();
    const strategy = state.strategies.find((s) => s.id === strategyId);
    if (!strategy || strategy.mode === nextMode) return;

    const updatedList = state.strategies.map((s) =>
      s.id === strategyId ? { ...s, mode: nextMode } : s
    );
    const hasLive = updatedList.some((s) => s.mode === TRADING_MODE.LIVE);

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: nextMode === TRADING_MODE.LIVE ? LOG_LEVEL.WARNING : LOG_LEVEL.INFO,
      strategyId,
      message: `Strategy "${strategy.name}" trading mode switched from ${strategy.mode.toUpperCase()} to ${nextMode.toUpperCase()}.`,
    });

    set({
      strategies: updatedList,
      account: {
        ...state.account,
        mode: hasLive ? TRADING_MODE.LIVE : TRADING_MODE.PAPER,
      },
      logs,
    });

    get().pushToast({
      type: nextMode === TRADING_MODE.LIVE ? 'warning' : 'info',
      title: `Switched to ${nextMode.toUpperCase()} Mode`,
      message: `${strategy.name} is now set to ${nextMode.toUpperCase()} execution.`,
    });
  },

  updateStrategyCapital: (strategyId, nextCapital) => {
    const state = get();
    const strategy = state.strategies.find((s) => s.id === strategyId);
    if (!strategy) return { ok: false, error: 'Strategy not found.' };

    const validation = riskValidationService.validateStrategyCapital(
      nextCapital,
      state.riskSettings,
      {
        strategies: state.strategies,
        strategyId,
        accountCapital: state.account.capital,
      }
    );
    if (!validation.valid) {
      return { ok: false, error: validation.error };
    }

    const numericCap = Math.round(Number(nextCapital) * 100) / 100;
    const nextStrategies = state.strategies.map((s) =>
      s.id === strategyId ? { ...s, allocatedCapital: numericCap } : s
    );

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId,
      message: `Allocated capital for "${strategy.name}" updated to ${formatCurrency(numericCap)}.`,
    });

    set({ strategies: nextStrategies, logs });
    get().pushToast({
      type: 'success',
      title: 'Capital Allocation Saved',
      message: `${strategy.name} allocated capital set to ${formatCurrency(numericCap)}.`,
    });

    return { ok: true, error: null };
  },

  squareOffPosition: (positionId) => {
    const state = get();
    const pos = state.positions.find((p) => p.id === positionId);
    if (!pos) return;

    const realizedPnl = calculatePositionPnL(pos);
    const exitSide = pos.side === 'BUY' ? 'SELL' : 'BUY';

    const closingOrder = {
      id: `ORD-${++orderSeq}`,
      time: state.simulatedClockIso,
      strategyId: pos.strategyId,
      symbol: pos.symbol,
      side: exitSide,
      type: 'MARKET',
      qty: pos.qty,
      price: pos.ltp,
      status: ORDER_STATUS.EXECUTED,
      reason: null,
    };

    const completedTrade = {
      id: `TRD-${++tradeSeq}`,
      strategyId: pos.strategyId,
      symbol: pos.symbol,
      side: pos.side,
      qty: pos.qty,
      entryTime: pos.entryTime || state.simulatedClockIso,
      entryPrice: pos.avgPrice,
      exitTime: state.simulatedClockIso,
      exitPrice: pos.ltp,
      pnl: realizedPnl,
    };

    const remainingPositions = state.positions.filter((p) => p.id !== positionId);
    const nextOrders = [closingOrder, ...state.orders];
    const nextTrades = [completedTrade, ...state.trades];

    const derived = recomputeDerivedState({
      account: state.account,
      strategies: state.strategies,
      positions: remainingPositions,
      trades: nextTrades,
      intradaySeries: state.intradaySeries,
      simulatedClockIso: state.simulatedClockIso,
    });

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId: pos.strategyId,
      message: `Squared off ${pos.symbol} (${pos.side} ${pos.qty} qty @ ${formatCurrency(pos.ltp)}). Realized P&L: ${formatSignedPnL(realizedPnl)}.`,
    });

    set({
      positions: remainingPositions,
      orders: nextOrders,
      trades: nextTrades,
      strategies: derived.strategies,
      account: derived.account,
      intradaySeries: derived.intradaySeries,
      logs,
    });

    get().pushToast({
      type: 'success',
      title: 'Position Squared Off',
      message: `${pos.symbol} (${pos.qty} qty) closed at ${formatCurrency(pos.ltp)} · P&L ${formatSignedPnL(realizedPnl)}.`,
    });
  },

  cancelOpenOrder: (orderId) => {
    const state = get();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.status !== ORDER_STATUS.OPEN) return;

    const nextOrders = state.orders.map((o) =>
      o.id === orderId ? { ...o, status: ORDER_STATUS.CANCELLED } : o
    );

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId: order.strategyId,
      message: `Cancelled open ${order.type} order ${order.id} (${order.symbol} ${order.side} ${order.qty} qty @ ${formatCurrency(order.price)}).`,
    });

    set({ orders: nextOrders, logs });
    get().pushToast({
      type: 'info',
      title: 'Order Cancelled',
      message: `Order ${order.id} for ${order.symbol} cancelled.`,
    });
  },

  submitSimulatedOrder: ({ strategyId, symbol, side = 'BUY', type = 'LIMIT', qty, price }) => {
    const state = get();
    const validation = riskValidationService.validateOrder({ qty }, state.riskSettings);

    if (!validation.valid) {
      const rejectedOrder = {
        id: `ORD-${++orderSeq}`,
        time: state.simulatedClockIso,
        strategyId,
        symbol,
        side,
        type,
        qty: Number(qty),
        price: Number(price),
        status: ORDER_STATUS.REJECTED,
        reason: validation.reason,
      };
      const { logs } = prependLogEvent(state.logs, {
        timeIso: state.simulatedClockIso,
        level: LOG_LEVEL.WARNING,
        strategyId,
        message: `Order ${rejectedOrder.id} (${symbol} ${side} ${qty} qty) rejected: ${validation.reason} (max ${state.riskSettings.maxOrderQty}).`,
      });
      set({
        orders: [rejectedOrder, ...state.orders],
        logs,
      });
      get().pushToast({
        type: 'error',
        title: 'Order Rejected — Qty limit',
        message: `${symbol} (${qty} qty) exceeded max order quantity (${state.riskSettings.maxOrderQty}).`,
      });
      return { ok: false, reason: validation.reason };
    }

    if (
      type === 'MARKET' &&
      riskValidationService.isMaxOpenPositionsReached(state.positions.length, state.riskSettings)
    ) {
      const rejectedOrder = {
        id: `ORD-${++orderSeq}`,
        time: state.simulatedClockIso,
        strategyId,
        symbol,
        side,
        type,
        qty: Number(qty),
        price: Number(price),
        status: ORDER_STATUS.REJECTED,
        reason: 'Max open positions limit reached',
      };
      const { logs } = prependLogEvent(state.logs, {
        timeIso: state.simulatedClockIso,
        level: LOG_LEVEL.WARNING,
        strategyId,
        message: `Order ${rejectedOrder.id} (${symbol}) rejected: Max open positions (${state.riskSettings.maxOpenPositions}) reached.`,
      });
      set({ orders: [rejectedOrder, ...state.orders], logs });
      get().pushToast({
        type: 'error',
        title: 'Order Rejected — Max Positions',
        message: `Cannot open new position: ${state.positions.length}/${state.riskSettings.maxOpenPositions} positions open.`,
      });
      return { ok: false, reason: 'Max open positions limit reached' };
    }

    if (type === 'MARKET') {
      const execOrder = {
        id: `ORD-${++orderSeq}`,
        time: state.simulatedClockIso,
        strategyId,
        symbol,
        side,
        type: 'MARKET',
        qty: Number(qty),
        price: Number(price),
        status: ORDER_STATUS.EXECUTED,
        reason: null,
      };
      const newPosition = {
        id: `POS-${++posSeq}`,
        symbol,
        strategyId,
        side,
        qty: Number(qty),
        avgPrice: Number(price),
        ltp: Number(price),
        entryTime: state.simulatedClockIso,
        tickSize: 0.05,
        volatility: 1.5,
        marginRate: 0.2,
      };
      const nextPositions = [...state.positions, newPosition];
      const derived = recomputeDerivedState({
        account: state.account,
        strategies: state.strategies,
        positions: nextPositions,
        trades: state.trades,
        intradaySeries: state.intradaySeries,
        simulatedClockIso: state.simulatedClockIso,
      });
      const { logs } = prependLogEvent(state.logs, {
        timeIso: state.simulatedClockIso,
        level: LOG_LEVEL.INFO,
        strategyId,
        message: `Order ${execOrder.id} executed: opened ${side} ${qty} qty ${symbol} @ ${formatCurrency(price)}.`,
      });
      set({
        orders: [execOrder, ...state.orders],
        positions: nextPositions,
        strategies: derived.strategies,
        account: derived.account,
        intradaySeries: derived.intradaySeries,
        logs,
      });
      if (
        riskValidationService.isMaxOpenPositionsReached(
          nextPositions.length,
          state.riskSettings
        )
      ) {
        get().pushToast({
          type: 'warning',
          title: 'Max Open Positions Reached',
          message: `Open positions (${nextPositions.length}/${state.riskSettings.maxOpenPositions}) has reached your configured limit.`,
        });
      } else {
        get().pushToast({
          type: 'success',
          title: 'Simulated Position Opened',
          message: `${symbol} ${side} ${qty} qty executed at ${formatCurrency(price)}.`,
        });
      }
      return { ok: true };
    }

    const openOrder = {
      id: `ORD-${++orderSeq}`,
      time: state.simulatedClockIso,
      strategyId,
      symbol,
      side,
      type,
      qty: Number(qty),
      price: Number(price),
      status: ORDER_STATUS.OPEN,
      reason: null,
    };
    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId,
      message: `Placed open ${type} order ${openOrder.id} (${symbol} ${side} ${qty} qty @ ${formatCurrency(price)}).`,
    });
    set({ orders: [openOrder, ...state.orders], logs });
    get().pushToast({
      type: 'success',
      title: 'Order Placed',
      message: `${openOrder.id}: ${symbol} ${side} ${qty} qty added to Open Orders.`,
    });
    return { ok: true };
  },

  saveRiskSettings: (draftSettings) => {
    const state = get();
    const validation = riskValidationService.validateRiskSettingsForm(
      draftSettings,
      state.strategies,
      state.account.capital
    );

    if (!validation.valid) {
      return { ok: false, errors: validation.errors };
    }

    const normalized = {
      dailyLossLimit: Math.round(Number(draftSettings.dailyLossLimit) * 100) / 100,
      maxCapitalPerStrategy:
        Math.round(Number(draftSettings.maxCapitalPerStrategy) * 100) / 100,
      maxOpenPositions: Number(draftSettings.maxOpenPositions),
      maxOrderQty: Number(draftSettings.maxOrderQty),
    };

    let nextLogs = state.logs;
    const savedLog = prependLogEvent(nextLogs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.INFO,
      strategyId: 'SYSTEM',
      message: `Risk limits saved — Daily Loss: ${formatCurrency(normalized.dailyLossLimit)}, Max Strategy Capital: ${formatCurrency(normalized.maxCapitalPerStrategy)}, Max Open Positions: ${normalized.maxOpenPositions}, Max Order Qty: ${normalized.maxOrderQty}.`,
    });
    nextLogs = savedLog.logs;

    let nextStrategies = state.strategies;
    let nextDailyBreached = state.dailyLossLimitBreached;

    if (
      riskValidationService.isDailyLossLimitBreached(
        state.account.todayPnl,
        normalized
      ) &&
      !state.dailyLossLimitBreached
    ) {
      nextDailyBreached = true;
      nextStrategies = state.strategies.map((s) =>
        s.status === STRATEGY_STATUS.ERROR
          ? { ...s, lossLimitStopped: true }
          : { ...s, status: STRATEGY_STATUS.STOPPED, lossLimitStopped: true }
      );
      const breachLog = prependLogEvent(nextLogs, {
        timeIso: state.simulatedClockIso,
        level: LOG_LEVEL.ERROR,
        strategyId: 'SYSTEM',
        message: `Updated daily loss limit (${formatCurrency(normalized.dailyLossLimit)}) immediately breached by current P&L (${formatSignedPnL(state.account.todayPnl)}). All strategies stopped.`,
      });
      nextLogs = breachLog.logs;
    }

    set({
      riskSettings: normalized,
      strategies: nextStrategies,
      dailyLossLimitBreached: nextDailyBreached,
      logs: nextLogs,
    });

    if (riskValidationService.isMaxOpenPositionsReached(state.positions.length, normalized)) {
      get().pushToast({
        type: 'warning',
        title: 'Risk Settings Saved — Position Limit Reached',
        message: `Active open positions (${state.positions.length}) meets/exceeds configured max (${normalized.maxOpenPositions}).`,
      });
    } else {
      get().pushToast({
        type: 'success',
        title: 'Risk Settings Updated',
        message: 'Updated risk parameters are active immediately across all strategies.',
      });
    }

    return { ok: true, errors: {} };
  },

  executeKillSwitch: ({ squareOffPositions = true } = {}) => {
    const state = get();
    const timeHms = formatTimeHMS(state.simulatedClockIso);

    // 1. Stop all strategies; preserve Error status for strategies already in Error
    const nextStrategiesBase = state.strategies.map((s) =>
      s.status === STRATEGY_STATUS.ERROR
        ? s
        : { ...s, status: STRATEGY_STATUS.STOPPED }
    );

    // 2. Cancel all open orders
    let cancelledOrderCount = 0;
    let nextOrders = state.orders.map((o) => {
      if (o.status === ORDER_STATUS.OPEN) {
        cancelledOrderCount += 1;
        return { ...o, status: ORDER_STATUS.CANCELLED };
      }
      return o;
    });

    // 3. Optionally square off all open positions
    let nextPositions = state.positions;
    let nextTrades = state.trades;
    const squaredOffCount = squareOffPositions ? state.positions.length : 0;

    if (squareOffPositions && state.positions.length > 0) {
      const closingOrders = [];
      const closingTrades = [];

      for (const pos of state.positions) {
        const realized = calculatePositionPnL(pos);
        const exitSide = pos.side === 'BUY' ? 'SELL' : 'BUY';
        closingOrders.push({
          id: `ORD-${++orderSeq}`,
          time: state.simulatedClockIso,
          strategyId: pos.strategyId,
          symbol: pos.symbol,
          side: exitSide,
          type: 'MARKET',
          qty: pos.qty,
          price: pos.ltp,
          status: ORDER_STATUS.EXECUTED,
          reason: null,
        });
        closingTrades.push({
          id: `TRD-${++tradeSeq}`,
          strategyId: pos.strategyId,
          symbol: pos.symbol,
          side: pos.side,
          qty: pos.qty,
          entryTime: pos.entryTime || state.simulatedClockIso,
          entryPrice: pos.avgPrice,
          exitTime: state.simulatedClockIso,
          exitPrice: pos.ltp,
          pnl: realized,
        });
      }

      nextOrders = [...closingOrders, ...nextOrders];
      nextTrades = [...closingTrades, ...state.trades];
      nextPositions = [];
    }

    const derived = recomputeDerivedState({
      account: state.account,
      strategies: nextStrategiesBase,
      positions: nextPositions,
      trades: nextTrades,
      intradaySeries: state.intradaySeries,
      simulatedClockIso: state.simulatedClockIso,
    });

    const bannerMessage =
      squareOffPositions && squaredOffCount > 0
        ? `All trading stopped at ${timeHms} and all positions squared off (${squaredOffCount} closed). Start strategies again one by one.`
        : squareOffPositions
        ? `All trading stopped at ${timeHms} and all positions squared off. Start strategies again one by one.`
        : `All trading stopped at ${timeHms}. Start strategies again one by one.`;

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.ERROR,
      strategyId: 'SYSTEM',
      message: `GLOBAL KILL SWITCH EXECUTED at ${timeHms}: All active strategies stopped (Error states preserved), ${cancelledOrderCount} open order(s) cancelled${squareOffPositions ? `, ${squaredOffCount} position(s) squared off` : ''}.`,
    });

    set({
      strategies: derived.strategies,
      positions: nextPositions,
      orders: nextOrders,
      trades: nextTrades,
      account: derived.account,
      intradaySeries: derived.intradaySeries,
      logs,
      killDialogOpen: false,
      killSwitchBanner: {
        timeHms,
        squaredOffPositions: squareOffPositions,
        squaredOffCount,
        message: bannerMessage,
      },
    });

    get().pushToast({
      type: 'error',
      title: 'Kill Switch Executed',
      message: `All trading stopped at ${timeHms}. Restart strategies individually when safe.`,
    });
  },

  // Operational Simulation Diagnostics (for verifying edge cases cleanly in Phase 1)
  toggleBrokerConnection: () => {
    const state = get();
    const nextConnected = !state.account.brokerConnected;
    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: nextConnected ? LOG_LEVEL.INFO : LOG_LEVEL.ERROR,
      strategyId: 'SYSTEM',
      message: nextConnected
        ? 'Broker connection restored (Kite Connect OMS).'
        : 'Broker connection lost! Strategy Start controls locked until connection recovers.',
    });

    set({
      account: {
        ...state.account,
        brokerConnected: nextConnected,
      },
      lastUpdatedWallMs: nextConnected ? Date.now() : state.lastUpdatedWallMs,
      isStaleData: nextConnected ? false : state.isStaleData,
      logs,
    });

    get().pushToast({
      type: nextConnected ? 'success' : 'error',
      title: nextConnected ? 'Broker Connected' : 'Broker Disconnected',
      message: nextConnected
        ? 'OMS heartbeat restored. Strategy controls enabled.'
        : 'Broker feed disconnected. Start buttons disabled across all screens.',
    });
  },

  toggleFeedPause: () => {
    const state = get();
    const nextPaused = !state.feedPaused;
    set({
      feedPaused: nextPaused,
      lastUpdatedWallMs: nextPaused ? state.lastUpdatedWallMs : Date.now(),
      isStaleData: nextPaused ? state.isStaleData : false,
      staleSeconds: nextPaused ? state.staleSeconds : 0,
    });
    get().pushToast({
      type: nextPaused ? 'warning' : 'info',
      title: nextPaused ? 'Market Feed Paused' : 'Market Feed Resumed',
      message: nextPaused
        ? 'Simulated 1s ticks paused. Stale-data warning will trigger after 5 seconds.'
        : '1-second market ticks resumed.',
    });
  },

  simulateDailyLossBreach: () => {
    const state = get();
    if (
      state.dailyLossLimitBreached ||
      riskValidationService.isDailyLossLimitBreached(
        state.account.todayPnl,
        state.riskSettings
      )
    ) {
      return { ok: false, alreadyBreached: true };
    }

    const targetLoss = -(Math.abs(state.riskSettings.dailyLossLimit) + 4250);
    const currentPnl = state.account.todayPnl;
    const neededDelta = Math.round((targetLoss - currentPnl) * 100) / 100;

    const adverseTrade = {
      id: `TRD-${++tradeSeq}`,
      strategyId: 'STRAT-02',
      symbol: 'BANKNIFTY 31DEC FUT',
      side: 'SELL',
      qty: 120,
      entryTime: `${REFERENCE_DATE}T13:55:00`,
      entryPrice: 52100.0,
      exitTime: state.simulatedClockIso,
      exitPrice: Math.round((52100.0 - neededDelta / 120) * 100) / 100,
      pnl: neededDelta,
    };

    const nextTrades = [adverseTrade, ...state.trades];
    const nextStrategiesBase = state.strategies.map((s) =>
      s.status === STRATEGY_STATUS.ERROR
        ? { ...s, lossLimitStopped: true }
        : { ...s, status: STRATEGY_STATUS.STOPPED, lossLimitStopped: true }
    );

    const derived = recomputeDerivedState({
      account: state.account,
      strategies: nextStrategiesBase,
      positions: state.positions,
      trades: nextTrades,
      intradaySeries: state.intradaySeries,
      simulatedClockIso: state.simulatedClockIso,
    });

    const { logs } = prependLogEvent(state.logs, {
      timeIso: state.simulatedClockIso,
      level: LOG_LEVEL.ERROR,
      strategyId: 'SYSTEM',
      message: `Daily loss limit breached (${formatSignedPnL(derived.account.todayPnl)} vs -${formatCurrency(state.riskSettings.dailyLossLimit)} limit). All active strategies set to 'Stopped - loss limit' and Start disabled for today.`,
    });

    set({
      trades: nextTrades,
      strategies: derived.strategies,
      account: derived.account,
      intradaySeries: derived.intradaySeries,
      dailyLossLimitBreached: true,
      logs,
    });

    get().pushToast({
      type: 'error',
      title: 'Daily Loss Limit Breached',
      message: `Today's P&L reached ${formatSignedPnL(derived.account.todayPnl)}. All strategies stopped for the day.`,
    });

    return { ok: true, alreadyBreached: false };
  },

  resetSimulationSnapshot: () => {
    clearAllToastTimers();
    orderSeq = 9050;
    tradeSeq = 2410;
    posSeq = 110;
    const fresh = tradingDataProvider.getInitialSnapshot();
    set({
      ...fresh,
      tickCounter: 0,
      lastUpdatedWallMs: Date.now(),
      feedPaused: false,
      isStaleData: false,
      staleSeconds: 0,
      dailyLossLimitBreached: false,
      killSwitchBanner: null,
      killDialogOpen: false,
      toasts: [],
    });
  },
}));
