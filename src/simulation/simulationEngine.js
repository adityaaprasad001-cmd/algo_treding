import { STRATEGY_STATUS } from '../constants/tradingConstants';

/**
 * Centralized deterministic-feel market micro-tick generator.
 * Only moves prices smoothly along tick increments and reflects active market movement.
 */
export function computeNextSimulatedPositions(positions, strategies, tickCount) {
  if (!Array.isArray(positions) || positions.length === 0) return positions;

  return positions.map((pos, index) => {
    const strat = strategies.find((s) => s.id === pos.strategyId);
    // Open positions held on exchange still mark-to-market while market is open,
    // even if a strategy is paused/stopped.
    const tickSize = pos.tickSize || 0.05;
    const vol = pos.volatility || 1.5;

    // Combine deterministic wave + subtle micro-jitter for realistic terminal tape feel
    const wave = Math.sin((tickCount + index * 7) * 0.45) * 0.35;
    const jitter = (Math.random() - 0.485) * vol;
    const rawDelta = wave * (vol * 0.4) + jitter;

    // Snap strictly to exchange tick size (0.05)
    const snappedTicks = Math.round(rawDelta / tickSize);
    const delta = snappedTicks * tickSize;
    const nextLtp = Math.max(tickSize, Math.round((pos.ltp + delta) * 100) / 100);

    // Keep reference to strategy status for optional UI telemetry
    return {
      ...pos,
      ltp: nextLtp,
      strategyActive: strat?.status === STRATEGY_STATUS.RUNNING,
    };
  });
}

export function advanceSimulatedClock(isoString, seconds = 1) {
  const current = new Date(isoString);
  const next = new Date(current.getTime() + seconds * 1000);
  const yyyy = next.getFullYear();
  const mm = String(next.getMonth() + 1).padStart(2, '0');
  const dd = String(next.getDate()).padStart(2, '0');
  const hh = String(next.getHours()).padStart(2, '0');
  const mi = String(next.getMinutes()).padStart(2, '0');
  const ss = String(next.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}`;
}
