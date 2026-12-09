import React from 'react';
import { AlertTriangle, ShieldAlert, WifiOff, Clock } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';
import { riskValidationService } from '../../services/riskValidationService';
import { formatCurrency, formatSignedPnL } from '../../utils/formatters';

export function OperationalBanners() {
  const brokerConnected = useTradingStore((s) => s.account.brokerConnected);
  const todayPnl = useTradingStore((s) => s.account.todayPnl);
  const dailyLossLimitBreached = useTradingStore((s) => s.dailyLossLimitBreached);
  const riskSettings = useTradingStore((s) => s.riskSettings);
  const positionsCount = useTradingStore((s) => s.positions.length);
  const isStaleData = useTradingStore((s) => s.isStaleData);
  const staleSeconds = useTradingStore((s) => s.staleSeconds);
  const feedPaused = useTradingStore((s) => s.feedPaused);
  const toggleBrokerConnection = useTradingStore((s) => s.toggleBrokerConnection);
  const toggleFeedPause = useTradingStore((s) => s.toggleFeedPause);

  const maxPositionsReached = riskValidationService.isMaxOpenPositionsReached(
    positionsCount,
    riskSettings
  );

  const hasAnyBanner =
    !brokerConnected ||
    dailyLossLimitBreached ||
    isStaleData ||
    maxPositionsReached;

  if (!hasAnyBanner) return null;

  return (
    <div className="flex flex-col">
      {!brokerConnected && (
        <div
          role="alert"
          className="bg-[#B3433D]/20 border-b border-[#FF7A6E]/50 px-4 lg:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <WifiOff className="w-4 h-4 text-[#FF7A6E] shrink-0 mt-0.5 sm:mt-0" />
            <span className="text-[13px] text-[#E6E9EF] font-medium">
              <strong className="text-[#FF7A6E]">Broker disconnected:</strong> Order execution feed is offline. Strategy Start buttons are disabled on all screens.
            </span>
          </div>
          <button
            type="button"
            onClick={toggleBrokerConnection}
            className="self-end sm:self-auto min-h-[44px] px-3.5 rounded-[8px] border border-[#FF7A6E]/50 bg-[#12161D] hover:bg-[#1A1F28] text-[12px] font-semibold text-[#E6E9EF] shrink-0"
          >
            Reconnect Broker
          </button>
        </div>
      )}

      {dailyLossLimitBreached && (
        <div
          role="alert"
          className="bg-[#B3433D]/20 border-b border-[#FF7A6E]/50 px-4 lg:px-6 py-2 flex items-start sm:items-center gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 text-[#FF7A6E] shrink-0 mt-0.5 sm:mt-0" />
          <span className="text-[13px] text-[#E6E9EF] font-medium">
            <strong className="text-[#FF7A6E]">Daily Loss Limit Breached:</strong> Today&apos;s P&amp;L ({formatSignedPnL(todayPnl)}) reached the configured daily loss limit (-{formatCurrency(riskSettings.dailyLossLimit)}). All active strategies have been stopped and Start buttons remain disabled for the rest of the day.
          </span>
        </div>
      )}

      {isStaleData && (
        <div
          role="alert"
          className="bg-[#F5A524]/15 border-b border-[#F5A524]/50 px-4 lg:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <Clock className="w-4 h-4 text-[#F5A524] shrink-0 mt-0.5 sm:mt-0" />
            <span className="text-[13px] text-[#E6E9EF] font-medium">
              <strong className="text-[#F5A524]">Stale data warning:</strong> Market updates have stopped for {staleSeconds}s (&gt;5s threshold). Displayed LTP and P&amp;L figures may lag live market prices.
            </span>
          </div>
          {feedPaused && (
            <button
              type="button"
              onClick={toggleFeedPause}
              className="self-end sm:self-auto min-h-[44px] px-3.5 rounded-[8px] border border-[#F5A524]/50 bg-[#12161D] hover:bg-[#1A1F28] text-[12px] font-semibold text-[#E6E9EF] shrink-0"
            >
              Resume Feed
            </button>
          )}
        </div>
      )}

      {maxPositionsReached && (
        <div
          role="status"
          className="bg-[#F5A524]/12 border-b border-[#F5A524]/40 px-4 lg:px-6 py-2 flex items-center gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-[#F5A524] shrink-0" />
          <span className="text-[12px] text-[#E6E9EF]">
            <strong className="text-[#F5A524]">Max open positions reached ({positionsCount} / {riskSettings.maxOpenPositions}):</strong> New position-opening market orders will be blocked until exposure is reduced or limit is adjusted in Risk.
          </span>
        </div>
      )}
    </div>
  );
}
