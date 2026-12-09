import { STRATEGY_STATUS } from '../constants/tradingConstants';
import { formatCurrency } from '../utils/formatters';

/**
 * Centralized risk validation and safety rule engine (BRD Section 8 & Section 12).
 * Used across Risk settings, Strategy capital updates, Order checks, and Simulation ticks.
 */
export const riskValidationService = {
  isDailyLossLimitBreached(todayPnl, riskSettings) {
    const limit = Math.abs(Number(riskSettings?.dailyLossLimit) || 0);
    if (limit <= 0) return false;
    return Number(todayPnl) <= -limit;
  },

  isMaxOpenPositionsReached(openPositionsCount, riskSettings) {
    const maxPos = Number(riskSettings?.maxOpenPositions) || 0;
    if (maxPos <= 0) return false;
    return openPositionsCount >= maxPos;
  },

  validateOrder(orderDraft, riskSettings) {
    const qty = Number(orderDraft?.qty) || 0;
    const maxQty = Number(riskSettings?.maxOrderQty) || 0;
    if (qty <= 0) {
      return { valid: false, reason: 'Invalid order quantity' };
    }
    if (maxQty > 0 && qty > maxQty) {
      return { valid: false, reason: 'Qty limit' };
    }
    return { valid: true, reason: null };
  },

  validateStrategyCapital(
    allocatedCapital,
    riskSettings,
    { strategies = [], strategyId = null, accountCapital = null } = {}
  ) {
    const raw =
      typeof allocatedCapital === 'string'
        ? allocatedCapital.trim()
        : allocatedCapital;
    if (raw === '' || raw === null || raw === undefined) {
      return {
        valid: false,
        error: 'Allocated capital must be greater than ₹0.00.',
      };
    }

    const numericCap = Number(raw);
    const maxCap = Number(riskSettings?.maxCapitalPerStrategy) || 0;

    if (!Number.isFinite(numericCap) || numericCap <= 0) {
      return {
        valid: false,
        error: 'Allocated capital must be greater than ₹0.00.',
      };
    }

    const proposedCap = Math.round(numericCap * 100) / 100;
    if (proposedCap <= 0) {
      return {
        valid: false,
        error: 'Allocated capital must be greater than ₹0.00.',
      };
    }

    if (maxCap > 0 && proposedCap > maxCap) {
      return {
        valid: false,
        error: `Allocated capital (${formatCurrency(proposedCap)}) exceeds the configured Maximum Capital per Strategy limit (${formatCurrency(maxCap)}).`,
      };
    }

    const capLimit = Number(accountCapital);
    if (
      Array.isArray(strategies) &&
      strategies.length > 0 &&
      Number.isFinite(capLimit) &&
      capLimit > 0
    ) {
      const otherStrategiesTotal = Math.round(
        strategies.reduce(
          (sum, s) =>
            s.id === strategyId ? sum : sum + (Number(s.allocatedCapital) || 0),
          0
        ) * 100
      ) / 100;
      const proposedAggregate =
        Math.round((otherStrategiesTotal + proposedCap) * 100) / 100;

      if (proposedAggregate > capLimit) {
        const remainingForStrategy = Math.max(
          0,
          Math.round((capLimit - otherStrategiesTotal) * 100) / 100
        );
        return {
          valid: false,
          error: `Total allocated capital across all strategies (${formatCurrency(proposedAggregate)}) cannot exceed total account capital (${formatCurrency(capLimit)}). Maximum available for this strategy is ${formatCurrency(remainingForStrategy)}.`,
        };
      }
    }

    return { valid: true, error: null };
  },

  validateRiskSettingsForm(draftSettings, strategies = [], accountCapital = 2500000) {
    const errors = {};
    const dailyLoss = Number(draftSettings.dailyLossLimit);
    const maxCap = Number(draftSettings.maxCapitalPerStrategy);
    const maxPos = Number(draftSettings.maxOpenPositions);
    const maxQty = Number(draftSettings.maxOrderQty);

    if (!Number.isFinite(dailyLoss) || dailyLoss <= 0) {
      errors.dailyLossLimit = 'Daily loss limit must be a positive currency value.';
    } else if (dailyLoss > accountCapital) {
      errors.dailyLossLimit = `Daily loss limit cannot exceed total account capital (${formatCurrency(accountCapital)}).`;
    }

    if (!Number.isFinite(maxCap) || maxCap <= 0) {
      errors.maxCapitalPerStrategy = 'Maximum capital per strategy must be greater than ₹0.00.';
    } else {
      const offending = strategies.filter((s) => Number(s.allocatedCapital) > maxCap);
      if (offending.length > 0) {
        const highest = offending.reduce((a, b) =>
          a.allocatedCapital >= b.allocatedCapital ? a : b
        );
        errors.maxCapitalPerStrategy = `Cannot save limit of ${formatCurrency(maxCap)}: "${highest.name}" currently has ${formatCurrency(highest.allocatedCapital)} allocated. Reduce strategy capital first or set a limit ≥ ${formatCurrency(highest.allocatedCapital)}.`;
      }
    }

    if (!Number.isInteger(maxPos) || maxPos < 1 || maxPos > 100) {
      errors.maxOpenPositions = 'Maximum open positions must be a whole number between 1 and 100.';
    }

    if (!Number.isInteger(maxQty) || maxQty < 1) {
      errors.maxOrderQty = 'Maximum order quantity must be a whole number greater than 0.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
    };
  },

  canStartStrategy(strategy, { brokerConnected, dailyLossBreached }) {
    if (!brokerConnected) {
      return {
        allowed: false,
        reason: 'Broker disconnected — reconnect broker before starting strategies.',
      };
    }
    if (dailyLossBreached) {
      return {
        allowed: false,
        reason: 'Daily loss limit breached — strategy start is disabled for the remainder of the session.',
      };
    }
    if (strategy?.status === STRATEGY_STATUS.ERROR) {
      return {
        allowed: false,
        reason: 'Strategy is in Error state — acknowledge the error before starting.',
      };
    }
    return { allowed: true, reason: null };
  },

  computeRiskUsageMetrics({ todayPnl, positions, strategies, accountCapital, riskSettings }) {
    const lossAmount = todayPnl < 0 ? Math.abs(todayPnl) : 0;
    const dailyLossLimit = Number(riskSettings.dailyLossLimit) || 1;
    const dailyLossPct = Math.min(100, (lossAmount / dailyLossLimit) * 100);

    const openPosCount = positions.length;
    const maxPos = Number(riskSettings.maxOpenPositions) || 1;
    const openPosPct = Math.min(100, (openPosCount / maxPos) * 100);

    const totalAllocated = Math.round(
      strategies.reduce((sum, s) => sum + (Number(s.allocatedCapital) || 0), 0) * 100
    ) / 100;
    const numericAccountCap = Number(accountCapital) || 0;
    const unallocatedCapital = Math.max(
      0,
      Math.round((numericAccountCap - totalAllocated) * 100) / 100
    );
    const highestStrategyCapital = strategies.reduce(
      (max, s) => Math.max(max, Number(s.allocatedCapital) || 0),
      0
    );
    const maxCapPerStrategy = Number(riskSettings.maxCapitalPerStrategy) || 1;
    const maxStratCapPct = Math.min(100, (highestStrategyCapital / maxCapPerStrategy) * 100);
    const totalAllocatedPct = Math.min(
      100,
      (totalAllocated / (numericAccountCap || 1)) * 100
    );

    return {
      lossAmount,
      dailyLossLimit,
      dailyLossPct,
      dailyLossBreached: lossAmount >= dailyLossLimit,
      openPosCount,
      maxPos,
      openPosPct,
      maxPositionsReached: openPosCount >= maxPos,
      totalAllocated,
      accountCapital: numericAccountCap,
      unallocatedCapital,
      totalAllocatedPct,
      totalAllocationExceeded: totalAllocated > numericAccountCap,
      totalAllocationAtLimit:
        numericAccountCap > 0 && totalAllocated >= numericAccountCap,
      highestStrategyCapital,
      maxCapPerStrategy,
      maxStratCapPct,
    };
  },
};
