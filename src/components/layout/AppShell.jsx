import React from 'react';
import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { KillSwitchBanner } from '../feedback/KillSwitchBanner';
import { OperationalBanners } from '../feedback/OperationalBanners';
import { KillSwitchDialog } from '../dialogs/KillSwitchDialog';
import { ToastNotification } from '../feedback/ToastNotification';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { useMarketSimulation } from '../../hooks/useMarketSimulation';

export function AppShell() {
  useMarketSimulation();

  return (
    <div className="min-h-screen bg-[#0E1116] text-[#E6E9EF] flex flex-col">
      {/* Persistent Sticky Header Region: TopBar + Kill Switch & Operational Banners
          sit outside the page ErrorBoundary so emergency controls & warnings remain
          visible and reachable at all scroll depths (FR-05, NFR-02). */}
      <div className="sticky top-0 z-30 w-full bg-[#0E1116]">
        <TopBar />
        <KillSwitchBanner />
        <OperationalBanners />
      </div>

      <div className="flex-1 flex min-w-0">
        <Sidebar />

        <main className="flex-1 min-w-0 px-3 sm:px-5 lg:px-6 py-3 sm:py-3.5 pb-24 md:pb-8">
          <div className="max-w-[1560px] mx-auto space-y-3.5">
            <ErrorBoundary fallbackTitle="Screen module encountered an error">
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>

      <MobileNav />
      <KillSwitchDialog />
      <ToastNotification />
    </div>
  );
}
