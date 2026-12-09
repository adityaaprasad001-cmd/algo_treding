import React from 'react';
import { Link } from 'react-router-dom';
import { OctagonX } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';
import { TRADING_MODE } from '../../constants/tradingConstants';
import { formatTimeHMS } from '../../utils/formatters';
import { PnLValue } from '../common/PnLValue';
import { ModeBadge } from '../common/ModeBadge';

export function TopBar() {
  const account = useTradingStore((s) => s.account);
  const strategies = useTradingStore((s) => s.strategies);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);
  const openKillDialog = useTradingStore((s) => s.openKillDialog);

  const liveCount = strategies.filter((s) => s.mode === TRADING_MODE.LIVE).length;
  const paperCount = strategies.filter((s) => s.mode === TRADING_MODE.PAPER).length;
  const clockHms = formatTimeHMS(simulatedClockIso);

  return (
    <header
      aria-label="Global Status and Control Bar"
      className="w-full bg-[#12161D] border-b border-[#232833]"
    >
      {/* Primary Top Bar Row */}
      <div className="min-h-[56px] px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand + Desktop Status Pills */}
        <div className="flex items-center gap-3 lg:gap-5 min-w-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 shrink-0 rounded-[6px] py-1"
          >
            <span
              aria-hidden="true"
              className="w-6 h-6 rounded-[6px] bg-[#1A1F28] border border-[#4C8DFF]/60 flex items-center justify-center text-[11px] font-bold text-[#4C8DFF] tabular-nums-mono"
            >
              AC
            </span>
            <span className="text-[15px] font-bold tracking-tight text-[#E6E9EF] whitespace-nowrap">
              Algo Control
            </span>
          </Link>

          {/* Desktop & Tablet Status Strip */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3 flex-wrap">
            {/* 1. Broker Connection Indicator */}
            <div className="h-8 px-2.5 rounded-[6px] bg-[#0E1116] border border-[#232833] inline-flex items-center gap-2 text-[12px]">
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: account.brokerConnected ? '#3DD68C' : '#FF7A6E',
                }}
              />
              <span
                className={
                  account.brokerConnected
                    ? 'text-[#E6E9EF] font-medium'
                    : 'text-[#FF7A6E] font-semibold'
                }
              >
                {account.brokerConnected ? 'Broker connected' : 'Broker disconnected'}
              </span>
            </div>

            {/* 2. Market Status & Current Market Time */}
            <div className="h-8 px-2.5 rounded-[6px] bg-[#0E1116] border border-[#232833] inline-flex items-center gap-2 text-[12px]">
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: account.marketOpen ? '#3DD68C' : '#9AA3B2',
                }}
              />
              <span className="text-[#E6E9EF] font-medium">
                {account.marketOpen ? 'Market open' : 'Market closed'}
              </span>
              <span className="text-[#9AA3B2]">·</span>
              <span className="tabular-nums-mono text-[#9AA3B2]">{clockHms}</span>
            </div>

            {/* 3. Global Trading Mode & Live/Paper Strategy Counts */}
            <div className="h-8 px-2.5 rounded-[6px] bg-[#0E1116] border border-[#232833] inline-flex items-center gap-2 text-[12px]">
              <ModeBadge mode={account.mode} />
              <span className="tabular-nums-mono text-[12px]">
                <span className={liveCount > 0 ? 'text-[#FF7A6E] font-semibold' : 'text-[#9AA3B2]'}>
                  {liveCount} Live
                </span>
                <span className="text-[#9AA3B2]"> · {paperCount} Paper</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Today's Overall P&L + Global Kill Switch (Always Far Right) */}
        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          <div className="flex flex-col items-end">
            <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.04em] text-[#9AA3B2] leading-none">
              Today&apos;s P&amp;L
            </span>
            <PnLValue
              value={account.todayPnl}
              size="sm"
              className="sm:text-[16px] font-semibold mt-0.5"
            />
          </div>

          <button
            type="button"
            onClick={openKillDialog}
            className="min-h-[44px] px-3 sm:px-4 rounded-[8px] bg-[#B3433D] hover:bg-[#C94B44] active:bg-[#9E3934] border border-[#FF7A6E]/50 text-white text-[13px] sm:text-[14px] font-semibold inline-flex items-center gap-1.5 sm:gap-2 shrink-0 transition-colors"
          >
            <OctagonX className="w-4 h-4 shrink-0" />
            <span>Kill Switch</span>
          </button>
        </div>
      </div>

      {/* Mobile Secondary Telemetry Strip (<768px) — zero horizontal overflow at 390px */}
      <div className="md:hidden px-3 py-1.5 border-t border-[#232833] bg-[#0E1116]/75 flex items-center justify-between gap-2 text-[11px]">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor: account.brokerConnected ? '#3DD68C' : '#FF7A6E',
            }}
          />
          <span
            className={
              account.brokerConnected
                ? 'text-[#E6E9EF] truncate'
                : 'text-[#FF7A6E] font-semibold truncate'
            }
          >
            {account.brokerConnected ? 'Connected' : 'Disconnected'}
          </span>
          <span className="text-[#9AA3B2]">·</span>
          <span className="tabular-nums-mono text-[#9AA3B2]">
            {account.marketOpen ? 'Open' : 'Closed'} {clockHms}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 shrink-0">
          <ModeBadge mode={account.mode} />
          <span className="tabular-nums-mono text-[11px]">
            <span className={liveCount > 0 ? 'text-[#FF7A6E] font-semibold' : 'text-[#9AA3B2]'}>
              {liveCount}L
            </span>
            <span className="text-[#9AA3B2]">·{paperCount}P</span>
          </span>
        </div>
      </div>
    </header>
  );
}
