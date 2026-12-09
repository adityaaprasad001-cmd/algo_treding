import React from 'react';
import { Play, Pause, Square, CheckCircle } from 'lucide-react';
import { STRATEGY_STATUS } from '../../constants/tradingConstants';
import { useTradingStore } from '../../store/useTradingStore';
import { riskValidationService } from '../../services/riskValidationService';

export function StrategyActionsCell({ strategy, onOpenDetails }) {
  const brokerConnected = useTradingStore((s) => s.account.brokerConnected);
  const dailyLossLimitBreached = useTradingStore((s) => s.dailyLossLimitBreached);
  const startStrategy = useTradingStore((s) => s.startStrategy);
  const pauseStrategy = useTradingStore((s) => s.pauseStrategy);
  const stopStrategy = useTradingStore((s) => s.stopStrategy);
  const acknowledgeStrategyError = useTradingStore((s) => s.acknowledgeStrategyError);

  const status = strategy.status;
  const startCheck = riskValidationService.canStartStrategy(strategy, {
    brokerConnected,
    dailyLossBreached: dailyLossLimitBreached,
  });

  const handleWrap = (e, fn) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
      {status === STRATEGY_STATUS.RUNNING && (
        <>
          <button
            type="button"
            onClick={(e) => handleWrap(e, () => pauseStrategy(strategy.id))}
            className="min-h-[44px] px-2.5 rounded-[8px] border border-[#F5A524]/50 bg-[#F5A524]/10 hover:bg-[#F5A524]/20 text-[#F5A524] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors"
          >
            <Pause className="w-3.5 h-3.5 shrink-0" />
            <span>Pause</span>
          </button>
          <button
            type="button"
            onClick={(e) => handleWrap(e, () => stopStrategy(strategy.id))}
            className="min-h-[44px] px-2.5 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[#E6E9EF] text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
          >
            <Square className="w-3.5 h-3.5 text-[#9AA3B2] shrink-0" />
            <span>Stop</span>
          </button>
        </>
      )}

      {status === STRATEGY_STATUS.PAUSED && (
        <>
          <button
            type="button"
            disabled={!startCheck.allowed}
            title={startCheck.reason || 'Start strategy'}
            onClick={(e) => handleWrap(e, () => startStrategy(strategy.id))}
            className={`min-h-[44px] px-2.5 rounded-[8px] border text-[12px] font-semibold inline-flex items-center gap-1 transition-colors ${
              startCheck.allowed
                ? 'border-[#3DD68C]/50 bg-[#1F7A52]/25 hover:bg-[#1F7A52]/40 text-[#3DD68C]'
                : 'border-[#232833] bg-[#0E1116] text-[#9AA3B2]/50 cursor-not-allowed'
            }`}
          >
            <Play className="w-3.5 h-3.5 shrink-0" />
            <span>Start</span>
          </button>
          <button
            type="button"
            onClick={(e) => handleWrap(e, () => stopStrategy(strategy.id))}
            className="min-h-[44px] px-2.5 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[#E6E9EF] text-[12px] font-medium inline-flex items-center gap-1 transition-colors"
          >
            <Square className="w-3.5 h-3.5 text-[#9AA3B2] shrink-0" />
            <span>Stop</span>
          </button>
        </>
      )}

      {status === STRATEGY_STATUS.STOPPED && (
        <button
          type="button"
          disabled={!startCheck.allowed}
          title={startCheck.reason || 'Start strategy'}
          onClick={(e) => handleWrap(e, () => startStrategy(strategy.id))}
          className={`min-h-[44px] px-2.5 rounded-[8px] border text-[12px] font-semibold inline-flex items-center gap-1 transition-colors ${
            startCheck.allowed
              ? 'border-[#3DD68C]/50 bg-[#1F7A52]/25 hover:bg-[#1F7A52]/40 text-[#3DD68C]'
              : 'border-[#232833] bg-[#0E1116] text-[#9AA3B2]/50 cursor-not-allowed'
          }`}
        >
          <Play className="w-3.5 h-3.5 shrink-0" />
          <span>Start</span>
        </button>
      )}

      {status === STRATEGY_STATUS.ERROR && (
        <button
          type="button"
          onClick={(e) => handleWrap(e, () => acknowledgeStrategyError(strategy.id))}
          className="min-h-[44px] px-2.5 rounded-[8px] border border-[#FF7A6E]/60 bg-[#B3433D]/20 hover:bg-[#B3433D]/35 text-[#FF7A6E] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors"
        >
          <CheckCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Acknowledge</span>
        </button>
      )}

      {onOpenDetails && (
        <button
          type="button"
          onClick={(e) => handleWrap(e, () => onOpenDetails(strategy))}
          className="min-h-[44px] px-2.5 rounded-[8px] border border-[#232833] bg-transparent hover:bg-[#1A1F28] text-[12px] font-medium text-[#4C8DFF] transition-colors"
        >
          Details
        </button>
      )}
    </div>
  );
}
