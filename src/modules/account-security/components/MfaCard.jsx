import { useEffect, useState } from 'react';
import { Copy, KeyRound } from 'lucide-react';
import { Button } from '../../shared/ui/Button';
import { OtpInput } from '../../shared/ui/OtpInput';
import { FieldError } from '../../shared/ui/FieldError';
import { CARD_CLASS } from '../../shared/ui/formStyles';
import { DEMO_MFA_CODE } from '../constants/securityConstants';
import { useSecurityStore } from '../store/useSecurityStore';
import { useAppToast } from '../../shared/feedback/useAppToast';

const DEMO_DISCLOSURE =
  'Two-step verification is simulated: the setup key below is a fixed demo value and no authenticator app or TOTP verification is involved.';

export default function MfaCard({ sessionId, overview }) {
  const [step, setStep] = useState('idle');
  // The overview loads asynchronously — adopt the real MFA state when it arrives.
  useEffect(() => {
    if (overview && step === 'idle') setStep(overview.mfaEnabled ? 'enabled' : 'idle');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview?.mfaEnabled]);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const beginMfaSetup = useSecurityStore((s) => s.beginMfaSetup);
  const confirmMfaSetup = useSecurityStore((s) => s.confirmMfaSetup);
  const disableMfa = useSecurityStore((s) => s.disableMfa);
  const regenerateRecoveryCodes = useSecurityStore((s) => s.regenerateRecoveryCodes);
  const mfaSetup = useSecurityStore((s) => s.mfaSetup);
  const recoveryCodes = useSecurityStore((s) => s.recoveryCodes);
  const clearRecoveryCodes = useSecurityStore((s) => s.clearRecoveryCodes);
  const toast = useAppToast();

  const startSetup = async () => {
    setError('');
    const res = await beginMfaSetup({ sessionId });
    if (res.ok) {
      setStep('setup');
      setCode('');
    } else {
      setError(res.message || 'Could not start MFA setup.');
    }
  };

  const verify = async (event) => {
    event.preventDefault();
    setError('');
    if (code.replace(/\s/g, '').length !== 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setBusy(true);
    try {
      const res = await confirmMfaSetup({ sessionId, code: code.replace(/\s/g, '') });
      if (res.ok) {
        setStep('recovery');
        setCode('');
        toast.success('Two-step verification enabled (simulated)', 'Store the recovery codes below.');
      } else {
        setError(res.message || 'Invalid code.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    try {
      const res = await disableMfa({ sessionId });
      if (res.ok) {
        setStep('idle');
        toast.info('Two-step verification disabled (simulated)');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRegenerate = async () => {
    setBusy(true);
    try {
      const res = await regenerateRecoveryCodes({ sessionId });
      if (res.ok) {
        setStep('recovery');
        toast.success('New recovery codes generated', 'Previous codes are now invalid (simulated).');
      }
    } finally {
      setBusy(false);
    }
  };

  const copySetupKey = async () => {
    try {
      await navigator.clipboard.writeText(mfaSetup?.secret || '');
      toast.info('Setup key copied', 'Synthetic value — not a real credential.');
    } catch {
      toast.warning('Clipboard unavailable', 'Select the key and copy it manually.');
    }
  };

  const copyAllCodes = async () => {
    try {
      await navigator.clipboard.writeText((recoveryCodes || []).map((c) => c.code).join('\n'));
      toast.info('Recovery codes copied', 'Demo only — never store real recovery codes in a browser.');
    } catch {
      toast.warning('Clipboard unavailable', 'Select the codes and copy them manually.');
    }
  };

  const remaining = overview?.recoveryCodesRemaining ?? 0;
  const total = overview?.recoveryCodesTotal ?? 10;
  const showCodes = step === 'recovery' && Array.isArray(recoveryCodes) && recoveryCodes.length > 0;

  return (
    <section className={CARD_CLASS} aria-labelledby="mfa-heading">
      <div className="border-b border-[#232833] px-4 py-3">
        <h3 id="mfa-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
          Two-step verification
        </h3>
        <p className="mt-0.5 text-[12px] text-[#9AA3B2]">{DEMO_DISCLOSURE}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <KeyRound size={16} className="text-[#9AA3B2]" aria-hidden="true" />
            <span className="text-[13px] font-medium text-[#E6E9EF]">
              Status: {overview?.mfaEnabled ? 'Enabled' : 'Not enabled'}
            </span>
            {!overview?.mfaEnabled ? <span className="text-[12px] text-[#F5A524]">Recommended</span> : null}
          </div>

          {showCodes ? (
            <div>
              <p className="text-[13px] text-[#E6E9EF]">
                {remaining} of {total} recovery codes remaining.
              </p>
              <p className="text-[12px] text-[#9AA3B2]">Each code is single-use. Regenerating invalidates all previous codes.</p>
              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {recoveryCodes.map((entry, index) => (
                  <div
                    key={entry.code}
                    className={`flex items-center gap-2 rounded-[6px] border border-[#232833] bg-[#0E1116] px-2 py-1 font-mono text-[13px] ${
                      entry.used ? 'text-[#9AA3B2] line-through' : 'text-[#E6E9EF]'
                    }`}
                  >
                    <span className="text-[#9AA3B2]">{String(index + 1).padStart(2, '0')}</span>
                    <span>{entry.code}</span>
                    {entry.used ? <span className="text-[11px] text-[#9AA3B2]">used</span> : null}
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" icon={Copy} onClick={copyAllCodes}>
                  Copy codes
                </Button>
                <Button variant="ghost" size="sm" onClick={clearRecoveryCodes}>
                  Hide codes
                </Button>
              </div>
            </div>
          ) : null}

          {step === 'setup' && mfaSetup ? (
            <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3">
              <p className="text-[13px] text-[#E6E9EF]">1. Add this account to your authenticator app</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <code className="rounded-[4px] border border-[#232833] bg-[#12161D] px-2 py-1 font-mono text-[13px] text-[#E6E9EF]">
                  {mfaSetup.secret}
                </code>
                <Button variant="ghost" size="sm" icon={Copy} onClick={copySetupKey}>
                  Copy
                </Button>
              </div>
              <p className="mt-2 text-[12px] text-[#9AA3B2]">
                Demo code <span className="font-mono text-[#F5A524]">{DEMO_MFA_CODE}</span> — any authenticator app would compute
                this from the key; in this demo it is fixed.
              </p>
              <p className="mt-3 text-[13px] text-[#E6E9EF]">2. Enter the 6-digit code to confirm</p>
              <form onSubmit={verify} className="mt-2 flex flex-wrap items-end gap-3">
                <OtpInput
                  id="sec-mfa-otp"
                  label="Verification code"
                  value={code}
                  onChange={setCode}
                  invalid={Boolean(error)}
                  disabled={busy}
                />
                <Button type="submit" variant="primary" loading={busy} disabled={busy}>
                  Verify &amp; enable
                </Button>
              </form>
              {error ? (
                <div className="mt-2">
                  <FieldError id="sec-mfa-error">{error}</FieldError>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 'enabled' && overview?.mfaEnabled ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={handleRegenerate} loading={busy} disabled={busy}>
                Regenerate codes
              </Button>
              <Button variant="dangerOutline" onClick={handleDisable} loading={busy} disabled={busy}>
                Disable two-step verification
              </Button>
            </div>
          ) : null}

          {step === 'recovery' && overview?.mfaEnabled ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={handleRegenerate} loading={busy} disabled={busy}>
                Regenerate codes
              </Button>
              <Button variant="dangerOutline" onClick={handleDisable} loading={busy} disabled={busy}>
                Disable two-step verification
              </Button>
            </div>
          ) : null}

          {step === 'idle' ? (
            <Button variant="primary" onClick={startSetup} loading={busy} disabled={busy}>
              Set up two-step verification
            </Button>
          ) : null}
        </div>

        <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3 text-[12px] leading-[17px] text-[#9AA3B2]">
          <p className="text-[13px] font-medium text-[#E6E9EF]">How it works</p>
          <ol className="mt-1 list-decimal space-y-1 pl-4">
            <li>Sign-in asks for a 6-digit code after your password.</li>
            <li>Codes come from an authenticator app on your phone.</li>
            <li>If you lose the device, one recovery code signs you in once.</li>
            <li>Regenerating codes invalidates every previous code.</li>
          </ol>
          <p className="mt-2 text-[#F5A524]">Simulated only — no real TOTP, SMS or push verification exists in this demo.</p>
        </div>
      </div>
    </section>
  );
}
