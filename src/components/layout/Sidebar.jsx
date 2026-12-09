import React from 'react';
import { NavLink } from 'react-router-dom';
import { PRIMARY_NAVIGATION, ACCOUNT_NAVIGATION } from '../../constants/navigation';
import { useTradingStore } from '../../store/useTradingStore';
import { useAuthStore } from '../../modules/auth/store/useAuthStore';
import { LogOut } from 'lucide-react';
import { formatTimeHMS } from '../../utils/formatters';
import { SimulationControlsPopover } from './SimulationControlsPopover';

export function Sidebar() {
  const feedPaused = useTradingStore((s) => s.feedPaused);
  const isStaleData = useTradingStore((s) => s.isStaleData);
  const brokerConnected = useTradingStore((s) => s.account.brokerConnected);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  let feedColor = '#3DD68C';
  let feedText = 'Mock Engine · 1s stream';
  if (!brokerConnected) {
    feedColor = '#FF7A6E';
    feedText = 'Broker feed offline';
  } else if (isStaleData) {
    feedColor = '#F5A524';
    feedText = 'Feed stale (>5s)';
  } else if (feedPaused) {
    feedColor = '#F5A524';
    feedText = 'Feed paused';
  }

  return (
    <aside
      aria-label="Primary Navigation"
      className="hidden md:flex md:flex-col md:w-[196px] xl:w-[220px] shrink-0 bg-[#12161D] border-r border-[#232833] min-h-[calc(100vh-57px)] justify-between"
    >
      <nav className="p-3 space-y-1">
        {PRIMARY_NAVIGATION.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `min-h-[44px] px-3 rounded-[8px] flex items-center justify-between gap-2.5 text-[14px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#1A1F28] text-[#E6E9EF]'
                    : 'text-[#9AA3B2] hover:text-[#E6E9EF] hover:bg-[#1A1F28]/50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="inline-flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-[#4C8DFF]' : 'text-[#9AA3B2]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#4C8DFF] shrink-0"
                    />
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        {/* Account section (AUTH-001) — additive; trading navigation above is unchanged */}
        <div className="pt-4 mt-4 border-t border-[#232833]" role="group" aria-label="Account">
          <div className="px-3 pb-1.5 text-[11px] uppercase tracking-[0.04em] text-[#9AA3B2]">
            Account
          </div>
          <div className="space-y-1">
            {ACCOUNT_NAVIGATION.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  className={({ isActive }) =>
                    `min-h-[44px] px-3 rounded-[8px] flex items-center justify-between gap-2.5 text-[14px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#1A1F28] text-[#E6E9EF]'
                        : 'text-[#9AA3B2] hover:text-[#E6E9EF] hover:bg-[#1A1F28]/50'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="inline-flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            isActive ? 'text-[#4C8DFF]' : 'text-[#9AA3B2]'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-[#4C8DFF] shrink-0"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
          <div className="mt-3 px-3 flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-7 h-7 shrink-0 rounded-[6px] bg-[#1A1F28] border border-[#232833] inline-flex items-center justify-center text-[11px] font-semibold text-[#4C8DFF]"
            >
              {user?.initials || 'AC'}
            </span>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[#E6E9EF] truncate">{user?.name || 'Account'}</div>
              <div className="text-[11px] text-[#9AA3B2] truncate">{user?.email || ''}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="mt-2 min-h-[44px] w-full px-3 rounded-[8px] flex items-center gap-3 text-[14px] font-medium text-[#9AA3B2] hover:text-[#E6E9EF] hover:bg-[#1A1F28]/50 transition-colors"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </nav>

      {/* Footer Data Source Status (BRD Section 6 Region 2) */}
      <div className="p-3 border-t border-[#232833] space-y-2.5">
        <div className="px-2.5 py-2 rounded-[8px] bg-[#0E1116] border border-[#232833]">
          <div className="text-[11px] uppercase tracking-[0.04em] text-[#9AA3B2]">
            Data Source
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: feedColor }}
            />
            <span className="text-[12px] font-medium text-[#E6E9EF] truncate">
              {feedText}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#9AA3B2] tabular-nums-mono">
            Tick: {formatTimeHMS(simulatedClockIso)}
          </div>
        </div>

        <SimulationControlsPopover />
      </div>
    </aside>
  );
}
