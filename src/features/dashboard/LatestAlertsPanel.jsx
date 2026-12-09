import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTradingStore } from '../../store/useTradingStore';
import { LOG_LEVEL } from '../../constants/tradingConstants';
import { formatTimeHMS } from '../../utils/formatters';

function LevelPill({ level }) {
  if (level === LOG_LEVEL.ERROR) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] bg-[#B3433D]/25 border border-[#FF7A6E]/50 text-[#FF7A6E] text-[10px] font-semibold uppercase tracking-[0.04em]">
        ERROR
      </span>
    );
  }
  if (level === LOG_LEVEL.WARNING) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] bg-[#F5A524]/15 border border-[#F5A524]/50 text-[#F5A524] text-[10px] font-semibold uppercase tracking-[0.04em]">
        WARN
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] bg-[#1A1F28] border border-[#232833] text-[#9AA3B2] text-[10px] font-semibold uppercase tracking-[0.04em]">
      INFO
    </span>
  );
}

export function LatestAlertsPanel() {
  const logs = useTradingStore((s) => s.logs);
  const latestFive = logs.slice(0, 5);

  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] flex flex-col justify-between overflow-hidden">
      <div>
        <div className="px-4 py-3 border-b border-[#232833] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-semibold text-[#E6E9EF]">Latest Alerts</h2>
            <p className="text-[11px] text-[#9AA3B2]">Most recent 5 system &amp; strategy events</p>
          </div>
          <Link
            to="/logs"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#4C8DFF] hover:underline py-1 shrink-0"
          >
            <span>View Logs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <ul className="divide-y divide-[#232833]">
          {latestFive.map((evt) => (
            <li key={evt.id} className="px-4 py-3 space-y-1 hover:bg-[#1A1F28]/40 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LevelPill level={evt.level} />
                  <span className="text-[11px] text-[#9AA3B2] tabular-nums-mono">
                    {evt.strategyId}
                  </span>
                </div>
                <span className="text-[11px] text-[#9AA3B2] tabular-nums-mono">
                  {formatTimeHMS(evt.time)}
                </span>
              </div>
              <p className="text-[12px] text-[#E6E9EF] leading-[17px]">{evt.message}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
