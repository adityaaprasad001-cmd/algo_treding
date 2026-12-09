import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { MoreHorizontal, X, LogOut } from 'lucide-react';
import { PRIMARY_NAVIGATION, ACCOUNT_NAVIGATION } from '../../constants/navigation';
import { SimulationControlsPopover } from './SimulationControlsPopover';
import { useAuthStore } from '../../modules/auth/store/useAuthStore';

export function MobileNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const primaryTabs = PRIMARY_NAVIGATION.slice(0, 4); // Dashboard, Strategies, Positions & Orders, Trade Log
  const secondaryTabs = PRIMARY_NAVIGATION.slice(4); // Performance, Risk, Logs

  const isSecondaryActive = secondaryTabs.some(
    (item) => location.pathname === item.path
  );
  // Account routes (KYC, Security) live in the "More" sheet too.
  const isAccountActive = ACCOUNT_NAVIGATION.some(
    (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
  );

  return (
    <>
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/70 flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Additional navigation modules"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="bg-[#12161D] border-t border-[#232833] rounded-t-[12px] p-4 pb-24 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#232833]">
              <span className="text-[13px] font-semibold text-[#E6E9EF]">
                More Modules &amp; Diagnostics
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] text-[#9AA3B2] hover:text-[#E6E9EF] hover:bg-[#1A1F28]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {secondaryTabs.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      `min-h-[48px] px-3.5 rounded-[8px] flex items-center justify-between text-[14px] font-medium ${
                        isActive
                          ? 'bg-[#1A1F28] text-[#E6E9EF] border border-[#4C8DFF]/40'
                          : 'bg-[#0E1116] text-[#9AA3B2] border border-[#232833]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="inline-flex items-center gap-3">
                          <Icon
                            className={`w-[18px] h-[18px] ${
                              isActive ? 'text-[#4C8DFF]' : 'text-[#9AA3B2]'
                            }`}
                          />
                          <span>{item.label}</span>
                        </span>
                        {isActive && (
                          <span className="w-2 h-2 rounded-full bg-[#4C8DFF]" />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#232833]">
              <div className="px-1 pb-1.5 text-[11px] uppercase tracking-[0.04em] text-[#9AA3B2]">
                Account
              </div>
              <div className="grid grid-cols-1 gap-1.5" role="group" aria-label="Account">
                {ACCOUNT_NAVIGATION.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      onClick={() => setMoreOpen(false)}
                      className={`min-h-[48px] px-3.5 rounded-[8px] flex items-center justify-between text-[14px] font-medium ${
                        active
                          ? 'bg-[#1A1F28] text-[#E6E9EF] border border-[#4C8DFF]/40'
                          : 'bg-[#0E1116] text-[#9AA3B2] border border-[#232833]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-3">
                        <Icon className={`w-[18px] h-[18px] ${active ? 'text-[#4C8DFF]' : 'text-[#9AA3B2]'}`} />
                        <span>{item.label}</span>
                      </span>
                      {active && <span className="w-2 h-2 rounded-full bg-[#4C8DFF]" />}
                    </NavLink>
                  );
                })}
                <div className="mt-1 flex items-center gap-3 px-1 py-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 shrink-0 rounded-[6px] bg-[#1A1F28] border border-[#232833] inline-flex items-center justify-center text-[12px] font-semibold text-[#4C8DFF]"
                  >
                    {user?.initials || 'AC'}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#E6E9EF] truncate">{user?.name || 'Account'}</div>
                    <div className="text-[12px] text-[#9AA3B2] truncate">{user?.email || ''}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    logout();
                  }}
                  className="min-h-[48px] px-3.5 rounded-[8px] flex items-center gap-3 text-[14px] font-medium bg-[#0E1116] text-[#9AA3B2] border border-[#232833] hover:text-[#E6E9EF]"
                >
                  <LogOut className="w-[18px] h-[18px]" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-[#232833]">
              <SimulationControlsPopover compact />
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#12161D] border-t border-[#232833] grid grid-cols-5 px-1 py-1"
      >
        {primaryTabs.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) =>
                `min-h-[52px] rounded-[6px] flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
                  isActive
                    ? 'bg-[#1A1F28] text-[#4C8DFF]'
                    : 'text-[#9AA3B2] hover:text-[#E6E9EF]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[10px] font-medium leading-none truncate max-w-full">
                {item.shortLabel}
              </span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={`min-h-[52px] rounded-[6px] flex flex-col items-center justify-center gap-1 px-1 transition-colors ${
            isSecondaryActive || isAccountActive || moreOpen
              ? 'bg-[#1A1F28] text-[#4C8DFF]'
              : 'text-[#9AA3B2] hover:text-[#E6E9EF]'
          }`}
        >
          <MoreHorizontal className="w-4 h-4 shrink-0" />
          <span className="text-[10px] font-medium leading-none">More</span>
        </button>
      </nav>
    </>
  );
}
