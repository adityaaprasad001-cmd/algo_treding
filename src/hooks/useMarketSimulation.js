import { useEffect } from 'react';
import { SIMULATION_TICK_MS } from '../constants/tradingConstants';
import { useTradingStore } from '../store/useTradingStore';

/**
 * Single centralized application-level 1-second simulation scheduler.
 * Mounted once inside AppShell so pages never run duplicate timers.
 */
export function useMarketSimulation() {
  const tickSimulation = useTradingStore((s) => s.tickSimulation);

  useEffect(() => {
    const intervalId = setInterval(() => {
      tickSimulation();
    }, SIMULATION_TICK_MS);

    return () => clearInterval(intervalId);
  }, [tickSimulation]);
}
