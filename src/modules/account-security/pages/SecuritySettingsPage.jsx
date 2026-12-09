import { useEffect } from 'react';
import { LogOut, Timer } from 'lucide-react';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { useSecurityOverview } from '../hooks/useSecurityOverview';
import { Button } from '../../shared/ui/Button';
import { DemoNotice } from '../../shared/ui/DemoNotice';
import SecurityOverviewCards from '../components/SecurityOverviewCards';
import ChangePasswordCard from '../components/ChangePasswordCard';
import MfaCard from '../components/MfaCard';
import ActiveSessionsCard from '../components/ActiveSessionsCard';
import SecurityActivityTimeline from '../components/SecurityActivityTimeline';
import { useAppToast } from '../../shared/feedback/useAppToast';

export default function SecuritySettingsPage() {
  const { overview, loading, error, sessionId } = useSecurityOverview();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const expireSession = useAuthStore((s) => s.expireSession);
  const toast = useAppToast();

  const handleLogout = async () => {
    toast.info('Signing out', 'Simulated sign-out — trading state is untouched.');
    await logout();
  };

  // Uses the same store action as the idle/absolute timers — identical semantics, no trading side effects.
  const handleSimulateExpiry = () => {
    expireSession('simulated');
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-[#E6E9EF]">Security settings</h1>
          <p className="mt-1 text-[13px] text-[#9AA3B2]">
            Signed in as <span className="font-medium text-[#E6E9EF]">{user?.email || 'owner@algocontrol.demo'}</span> · every action on
            this page is simulated; no server is contacted.
          </p>
        </div>
        <Button variant="secondary" icon={LogOut} onClick={handleLogout} data-testid="security-sign-out">
          Sign out
        </Button>
      </header>

      <DemoNotice
        title="Simulated security controls"
        body="Passwords, two-step verification, sessions and the activity log on this page are driven by a frontend mock service. Nothing here changes a real account, and no credentials or codes are stored in this browser."
      />

      {error ? (
        <div role="alert" className="rounded-[8px] border border-[#FF7A6E]/40 bg-[#FF7A6E]/10 px-3 py-2 text-[13px] text-[#FF7A6E]">
          {error}
        </div>
      ) : null}

      {loading && !overview ? (
        <p className="px-1 text-[13px] text-[#9AA3B2]">Loading security settings…</p>
      ) : null}

      <SecurityOverviewCards overview={overview} />

      <ChangePasswordCard sessionId={sessionId} />

      <MfaCard sessionId={sessionId} overview={overview} />

      <ActiveSessionsCard overview={overview} sessionId={sessionId} />

      <section className="rounded-[8px] border border-[#232833] bg-[#12161D]" aria-labelledby="security-activity-heading">
        <div className="border-b border-[#232833] px-4 py-3">
          <h3 id="security-activity-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
            Security activity
          </h3>
          <p className="mt-0.5 text-[12px] text-[#9AA3B2]">Sign-ins, verification changes and session events for this demo account.</p>
        </div>
        <SecurityActivityTimeline activity={overview?.activity} />
      </section>

      <section className="rounded-[8px] border border-[#232833] bg-[#12161D] p-4" aria-labelledby="session-tools-heading">
        <h3 id="session-tools-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
          Session tools (demo)
        </h3>
        <p className="mt-1 text-[12px] text-[#9AA3B2]">
          Simulate the idle or absolute session timer firing. The app returns to the sign-in screen; no trading action is triggered.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" icon={Timer} onClick={handleSimulateExpiry}>
            Simulate session expiry
          </Button>
        </div>
      </section>
    </div>
  );
}
