import { Clock3, KeyRound, MonitorSmartphone, ShieldCheck, ShieldOff } from 'lucide-react';
import { formatDateShort } from '../../../utils/formatters';

const CARD_BASE = 'rounded-[8px] border border-[#232833] bg-[#12161D] p-4';

export default function SecurityOverviewCards({ overview }) {
  if (!overview) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${CARD_BASE} animate-pulse`} style={{ minHeight: 92 }}>
            <div className="h-3 w-24 rounded bg-[#232833]" />
            <div className="mt-3 h-4 w-32 rounded bg-[#232833]" />
          </div>
        ))}
      </div>
    );
  }

  const lastLoginDate = overview.lastLoginAt ? formatDateShort(overview.lastLoginAt) : '—';
  const otherSessions = (overview.sessions || []).filter((s) => !s.isCurrent).length;
  const passwordDate = overview.passwordUpdatedAt ? `Updated ${formatDateShort(overview.passwordUpdatedAt)}` : 'Not changed';

  const cards = [
    {
      label: 'Two-step verification',
      value: overview.mfaEnabled ? 'Enabled' : 'Not enabled',
      detail: 'Authenticator app (simulated)',
      Icon: overview.mfaEnabled ? ShieldCheck : ShieldOff,
      tone: overview.mfaEnabled ? 'success' : 'danger',
    },
    {
      label: 'Last sign-in',
      value: lastLoginDate,
      detail: overview.lastLoginDevice || 'No sign-in recorded yet',
      Icon: Clock3,
      tone: 'neutral',
    },
    {
      label: 'Active sessions',
      value: String(overview.sessions?.length ?? 0),
      detail: otherSessions ? `${otherSessions} other device${otherSessions === 1 ? '' : 's'}` : 'Only this device',
      Icon: MonitorSmartphone,
      tone: 'neutral',
    },
    {
      label: 'Password',
      value: passwordDate,
      detail: 'Change regularly; never reuse passwords',
      Icon: KeyRound,
      tone: 'neutral',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, detail, Icon, tone }) => (
        <div key={label} className={CARD_BASE} style={{ minHeight: 92 }}>
          <div className="flex items-center gap-2">
            <Icon
              size={16}
              className={tone === 'danger' ? 'text-[#FF7A6E]' : tone === 'success' ? 'text-[#3DD68C]' : 'text-[#9AA3B2]'}
              aria-hidden="true"
            />
            <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#9AA3B2]">{label}</span>
          </div>
          <div className="mt-3 text-[16px] font-semibold text-[#E6E9EF]">{value}</div>
          <div className="mt-1 text-[12px] leading-[17px] text-[#9AA3B2]">{detail}</div>
        </div>
      ))}
    </div>
  );
}
