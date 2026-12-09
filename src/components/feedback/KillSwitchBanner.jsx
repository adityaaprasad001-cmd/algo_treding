import React from 'react';
import { OctagonAlert } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';

export function KillSwitchBanner() {
  const banner = useTradingStore((s) => s.killSwitchBanner);
  const dismissKillBanner = useTradingStore((s) => s.dismissKillBanner);

  if (!banner) return null;

  return (
    <div
      role="alert"
      className="bg-[#B3433D]/20 border-b border-[#FF7A6E]/50 px-4 lg:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
    >
      <div className="flex items-start sm:items-center gap-2.5 text-[#E6E9EF]">
        <OctagonAlert className="w-4 h-4 text-[#FF7A6E] shrink-0 mt-0.5 sm:mt-0" />
        <span className="text-[13px] font-medium">
          {banner.message}
        </span>
      </div>
      <button
        type="button"
        onClick={dismissKillBanner}
        className="self-end sm:self-auto min-h-[44px] px-3.5 rounded-[8px] border border-[#FF7A6E]/50 bg-[#12161D] hover:bg-[#1A1F28] text-[12px] font-semibold text-[#E6E9EF] shrink-0 transition-colors"
      >
        Dismiss
      </button>
    </div>
  );
}
