import { useState } from 'react';
import { MonitorSmartphone } from 'lucide-react';
import { Button } from '../../shared/ui/Button';
import { CARD_CLASS } from '../../shared/ui/formStyles';
import { useSecurityStore } from '../store/useSecurityStore';
import { useAppToast } from '../../shared/feedback/useAppToast';
import { ConfirmationDialog } from '../../../components/dialogs/ConfirmationDialog';
import { formatDateTimeCompact } from '../../../utils/formatters';

const CARD_BASE = 'rounded-[8px] border border-[#232833] bg-[#12161D]';

function SessionRow({ session, busy, onRevoke, currentSessionId }) {
  const isCurrent = session.isCurrent || session.id === currentSessionId;
  return (
    <li className="flex flex-col gap-3 border-b border-[#232833] px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <MonitorSmartphone size={16} className="shrink-0 text-[#9AA3B2]" aria-hidden="true" />
          <span className="text-[13px] font-medium text-[#E6E9EF]">{session.deviceLabel}</span>
          {isCurrent ? (
            <span className="rounded-[4px] border border-[#3DD68C]/40 bg-[#3DD68C]/10 px-1.5 py-0.5 text-[11px] font-medium text-[#3DD68C]">
              This device
            </span>
          ) : null}
        </div>
        <div className="mt-0.5 text-[12px] text-[#9AA3B2]">
          {session.browser} · {session.os} · {session.location || 'Unknown location'}
          {session.ip ? ` · ${session.ip}` : ''}
        </div>
        <div className="mt-0.5 text-[12px] text-[#9AA3B2]">
          Signed in {formatDateTimeCompact(session.issuedAt)} · Last active {formatDateTimeCompact(session.lastActiveAt)}
        </div>
      </div>
      {!isCurrent ? (
        <Button variant="dangerOutline" size="sm" onClick={onRevoke} disabled={busy} loading={busy && session.pendingRevoke}>
          Sign out
        </Button>
      ) : null}
    </li>
  );
}

export default function ActiveSessionsCard({ overview, sessionId }) {
  const [pendingRevoke, setPendingRevoke] = useState(null);
  const revokeSession = useSecurityStore((s) => s.revokeSession);
  const revokeOtherSessions = useSecurityStore((s) => s.revokeOtherSessions);
  const toast = useAppToast();

  const sessions = overview?.sessions || [];
  const otherCount = sessions.filter((s) => !s.isCurrent).length;

  const handleRevoke = async () => {
    const target = pendingRevoke;
    setPendingRevoke(null);
    const res = await revokeSession({ sessionId, targetSessionId: target.id });
    if (res.ok) {
      toast.success('Session signed out (simulated)', `${target.deviceLabel} · ${target.location || ''}`);
    } else {
      toast.error('Could not revoke session', res.message || 'The session may already be inactive.');
    }
  };

  const handleRevokeOthers = async () => {
    const res = await revokeOtherSessions({ sessionId });
    if (res.ok) {
      toast.success('Other sessions signed out (simulated)', `${res.revokedCount || otherCount} session(s) revoked.`);
    } else {
      toast.error('Could not revoke sessions', res.message || '');
    }
  };

  return (
    <section className={CARD_BASE} aria-labelledby="sessions-heading">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232833] px-4 py-3">
        <div>
          <h3 id="sessions-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
            Active sessions
          </h3>
          <p className="mt-0.5 text-[12px] text-[#9AA3B2]">Devices currently signed in to the demo account.</p>
        </div>
        {otherCount > 0 ? (
          <Button variant="secondary" size="sm" onClick={handleRevokeOthers} disabled={otherCount === 0}>
            Sign out of other devices
          </Button>
        ) : null}
      </div>
      {sessions.length === 0 ? (
        <p className="px-4 py-6 text-center text-[13px] text-[#9AA3B2]">No active sessions recorded.</p>
      ) : (
        <ul className="divide-y divide-[#232833]">
          {sessions.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              busy={false}
              currentSessionId={sessionId}
              onRevoke={() => setPendingRevoke(session)}
            />
          ))}
        </ul>
      )}
      <ConfirmationDialog
        open={Boolean(pendingRevoke)}
        title="Sign out this device?"
        description={
          pendingRevoke
            ? `${pendingRevoke.deviceLabel} · ${pendingRevoke.location || 'Unknown location'} will need to sign in again.`
            : ''
        }
        confirmLabel="Sign out device"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleRevoke}
        onCancel={() => setPendingRevoke(null)}
      />
    </section>
  );
}
