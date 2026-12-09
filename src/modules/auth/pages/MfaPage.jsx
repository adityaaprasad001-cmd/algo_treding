import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Clock, KeyRound, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { AUTH_STATUS, MOCK_CREDENTIALS, MOCK_RECOVERY_CODES } from '../constants/authConstants';
import { sanitizeReturnTo } from '../utils/authValidation';
import { AuthLayout } from '../components/AuthLayout';
import { OtpInput } from '../../shared/ui/OtpInput';
import { TextField } from '../../shared/ui/TextField';
import { Button } from '../../shared/ui/Button';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { DemoNotice } from '../../shared/ui/DemoNotice';

const RECOVERY_RE = /^AC-[A-Z0-9]{5}-[A-Z0-9]{5}$/i;

function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function MfaPage() {
  const status = useAuthStore((s) => s.status);
  const challenge = useAuthStore((s) => s.mfaChallenge);
  const error = useAuthStore((s) => s.error);
  const verifyMfa = useAuthStore((s) => s.verifyMfa);
  const verifyRecoveryCode = useAuthStore((s) => s.verifyRecoveryCode);
  const resendMfa = useAuthStore((s) => s.resendMfa);
  const cancelMfa = useAuthStore((s) => s.cancelMfa);
  const clearError = useAuthStore((s) => s.clearError);

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = sanitizeReturnTo(params.get('returnTo'), '/');

  const [mode, setMode] = useState('code'); // 'code' | 'recovery'
  const [code, setCode] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [localError, setLocalError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [remainingMs, setRemainingMs] = useState(() =>
    challenge ? Date.parse(challenge.expiresAt) - Date.now() : 0
  );

  useEffect(() => {
    if (!challenge) return undefined;
    const timer = setInterval(() => {
      setRemainingMs(Math.max(0, Date.parse(challenge.expiresAt) - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge]);

  useEffect(() => {
    if (status === AUTH_STATUS.AUTHENTICATED) {
      navigate(returnTo, { replace: true });
    }
  }, [status, navigate, returnTo]);

  const noChallenge = !challenge && (status === AUTH_STATUS.UNAUTHENTICATED || status === AUTH_STATUS.SESSION_EXPIRED);
  const expired = Boolean(challenge?.expired) || (Boolean(challenge) && remainingMs <= 0);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setLocalError(null);
    clearError();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setLocalError(null);
    if (mode === 'code') {
      if (code.replace(/\D/g, '').length !== 6) {
        setLocalError('Enter the 6-digit verification code.');
        return;
      }
      setSubmitting(true);
      const res = await verifyMfa(code);
      setSubmitting(false);
      if (res.ok) navigate(returnTo, { replace: true });
      return;
    }

    const normalized = recoveryInput.trim().toUpperCase();
    if (!RECOVERY_RE.test(normalized)) {
      setLocalError('Enter a recovery code in the format AC-XXXXX-XXXXX.');
      return;
    }
    setSubmitting(true);
    const res = await verifyRecoveryCode(normalized);
    setSubmitting(false);
    if (res.ok) navigate(returnTo, { replace: true });
  };

  const handleResend = async () => {
    setResending(true);
    setLocalError(null);
    setCode('');
    const res = await resendMfa();
    setResending(false);
    if (res.ok) setRemainingMs(Date.parse(res.challenge.expiresAt) - Date.now());
  };

  const handleBack = () => {
    cancelMfa();
    navigate('/login', { replace: true });
  };

  if (noChallenge) {
    return (
      <AuthLayout title="No verification pending" subtitle="There is no sign-in challenge waiting for confirmation.">
        <div className="space-y-4">
          <NoticeBanner tone="info" icon={ShieldCheck}>
            Verification challenges are created when you sign in. Start again from the sign-in screen.
          </NoticeBanner>
          <Button variant="secondary" fullWidth icon={ArrowLeft} onClick={() => navigate('/login', { replace: true })}>
            Back to sign in
          </Button>
        </div>
      </AuthLayout>
    );
  }

  const attemptsRemaining = challenge?.attemptsRemaining;

  return (
    <AuthLayout
      title="Two-step verification"
      subtitle={
        challenge
          ? `Enter the 6-digit code sent to ${challenge.maskedDestination}.`
          : 'Confirm it is you by entering the verification code.'
      }
    >
      {expired ? (
        <div className="space-y-4">
          <NoticeBanner tone="warning" icon={Clock} role="alert" title="This code has expired">
            Verification codes are valid for a limited time. Request a new code or go back to sign in.
          </NoticeBanner>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Button variant="secondary" icon={ArrowLeft} onClick={handleBack} fullWidth>
              Back to sign in
            </Button>
            <Button icon={RefreshCw} loading={resending} onClick={handleResend} fullWidth>
              {resending ? 'Sending new code…' : 'Request a new code'}
            </Button>
          </div>
          <DemoNotice title="Demo code">
            The simulated MFA code is <span className="tabular-nums-mono">{MOCK_CREDENTIALS.mfaCode}</span>. No TOTP
            verification takes place.
          </DemoNotice>
        </div>
      ) : (
        <form onSubmit={handleVerify} noValidate className="space-y-5">
          {mode === 'code' ? (
            <div className="space-y-2">
              <div id="otp-label" className="text-[12px] font-medium text-[#E6E9EF]">
                Verification code
                <span aria-hidden="true" className="text-[#FF7A6E]">
                  {' '}
                  *
                </span>
              </div>
              <OtpInput
                id="mfa-code"
                label="Verification code"
                value={code}
                onChange={(next) => {
                  setCode(next);
                  if (localError) setLocalError(null);
                  if (error) clearError();
                }}
                invalid={Boolean(error) || Boolean(localError)}
                disabled={submitting}
              />
              <p className="text-[11px] text-[#9AA3B2]">
                Paste or type the 6 digits. Code expires in{' '}
                <span className="tabular-nums-mono text-[#E6E9EF]">{formatCountdown(remainingMs)}</span>
                {typeof attemptsRemaining === 'number' && attemptsRemaining < 5
                  ? ` · ${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} remaining`
                  : ''}
              </p>
            </div>
          ) : (
            <TextField
              id="mfa-recovery"
              label="Recovery code"
              mono
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="AC-XXXXX-XXXXX"
              required
              value={recoveryInput}
              onChange={(e) => {
                setRecoveryInput(e.target.value);
                if (localError) setLocalError(null);
                if (error) clearError();
              }}
              error={null}
              hint="Each recovery code can be used once. Format: AC-XXXXX-XXXXX."
            />
          )}

          {(localError || error) && (
            <NoticeBanner tone="danger" role="alert" title={mode === 'code' ? 'Invalid code' : 'Recovery code rejected'}>
              {localError || error?.message}
            </NoticeBanner>
          )}

          <Button type="submit" fullWidth loading={submitting} icon={ShieldCheck}>
            {submitting ? 'Verifying…' : 'Verify'}
          </Button>

          <div className="flex flex-col gap-1 text-[12px]">
            <button
              type="button"
              onClick={() => switchMode(mode === 'code' ? 'recovery' : 'code')}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-[#4C8DFF] hover:underline self-start whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              {mode === 'code' ? 'Use a recovery code instead' : 'Use the 6-digit code instead'}
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-[#9AA3B2] hover:text-[#E6E9EF] self-start disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} aria-hidden="true" />
              {resending ? 'Sending…' : "Didn't receive a code? Resend"}
            </button>
          </div>

          <Link
            to="/login"
            onClick={(e) => {
              e.preventDefault();
              handleBack();
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] text-[13px] font-medium text-[#9AA3B2] hover:text-[#E6E9EF]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to sign in
          </Link>

          <DemoNotice title="Demo verification">
            {mode === 'code' ? (
              <>
                Simulated code: <span className="tabular-nums-mono">{MOCK_CREDENTIALS.mfaCode}</span>. No TOTP
                verification has occurred.
              </>
            ) : (
              <>
                Try the unused demo recovery code{' '}
                <span className="tabular-nums-mono">{MOCK_RECOVERY_CODES[0]}</span> (10 are listed in Security
                Settings).
              </>
            )}
          </DemoNotice>
        </form>
      )}
    </AuthLayout>
  );
}
