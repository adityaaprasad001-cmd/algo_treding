import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Link2Off, Loader2, Timer } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { validateResetPasswordForm } from '../utils/authValidation';
import { AuthLayout } from '../components/AuthLayout';
import { PasswordField } from '../../shared/ui/PasswordField';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { Button } from '../../shared/ui/Button';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { DemoNotice } from '../../shared/ui/DemoNotice';

export function ResetPasswordPage() {
  const validateResetToken = useAuthStore((s) => s.validateResetToken);
  const resetPassword = useAuthStore((s) => s.resetPassword);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';

  const [tokenState, setTokenState] = useState({ checking: true, valid: false, code: null, email: null });
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setTokenState({ checking: true, valid: false, code: null, email: null });
    (async () => {
      try {
        const res = token
          ? await validateResetToken(token)
          : { ok: false, valid: false, code: 'INVALID_TOKEN' };
        if (cancelled) return;
        if (res.ok && res.valid) {
          setTokenState({ checking: false, valid: true, code: null, email: res.email });
        } else {
          setTokenState({ checking: false, valid: false, code: res.code || 'INVALID_TOKEN', email: null });
        }
      } catch {
        if (!cancelled) setTokenState({ checking: false, valid: false, code: 'INVALID_TOKEN', email: null });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, validateResetToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateResetPasswordForm(form);
    setErrors(validationErrors);
    const firstKey = Object.keys(validationErrors)[0];
    if (firstKey) {
      document.getElementById(`reset-${firstKey}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const res = await resetPassword({ token, newPassword: form.password });
      if (res.ok) {
        setSucceeded(true);
      } else {
        setTokenState({ checking: false, valid: false, code: res.code || 'INVALID_TOKEN', email: null });
      }
    } catch {
      setTokenState({ checking: false, valid: false, code: 'INVALID_TOKEN', email: null });
    } finally {
      setSubmitting(false);
    }
  };

  if (tokenState.checking) {
    return (
      <AuthLayout title="Checking reset link" subtitle="Validating your password reset link.">
        <div role="status" aria-live="polite" className="flex items-center gap-2.5 text-[13px] text-[#9AA3B2] py-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#4C8DFF]" aria-hidden="true" />
          <span>Verifying link…</span>
        </div>
      </AuthLayout>
    );
  }

  if (!tokenState.valid) {
    const expired = tokenState.code === 'EXPIRED_TOKEN';
    const Icon = expired ? Timer : Link2Off;
    return (
      <AuthLayout
        title={expired ? 'Reset link expired' : 'Reset link invalid'}
        subtitle={
          expired ? 'Password reset links are valid for 30 minutes.' : 'This password reset link cannot be used.'
        }
      >
        <div className="space-y-4">
          <NoticeBanner tone="warning" icon={Icon} role="alert">
            {expired
              ? 'For your security, the link has expired. Request a new one to continue.'
              : 'The link is malformed, already used, or unknown. Request a new one to continue.'}
          </NoticeBanner>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Button fullWidth icon={KeyRound} onClick={() => navigate('/forgot-password', { replace: true })}>
              Request a new link
            </Button>
            <Button variant="secondary" fullWidth icon={ArrowLeft} onClick={() => navigate('/login', { replace: true })}>
              Back to sign in
            </Button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  if (succeeded) {
    return (
      <AuthLayout title="Password updated" subtitle="Your account password has been changed.">
        <div className="space-y-4">
          <NoticeBanner tone="success" icon={CheckCircle2} role="status" title="Success">
            Use your new password the next time you sign in. Other active sessions remain signed in.
          </NoticeBanner>
          <DemoNotice title="Simulated reset">
            The mock account password was updated in memory only. No password was persisted to browser storage.
          </DemoNotice>
          <Button fullWidth icon={ArrowLeft} onClick={() => navigate('/login', { replace: true })}>
            Sign in with new password
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle={
        tokenState.email
          ? `Resetting the password for ${tokenState.email}.`
          : 'Set a new password for your owner account.'
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <PasswordField
          id="reset-password"
          name="newPassword"
          label="New password"
          autoComplete="new-password"
          required
          value={form.password}
          onChange={(e) => {
            const { value } = e.target;
            setForm((prev) => ({ ...prev, password: value }));
            setErrors((prev) => {
              const copy = { ...prev };
              delete copy.password;
              if (copy.confirmPassword && value === form.confirmPassword) delete copy.confirmPassword;
              return copy;
            });
          }}
          error={errors.password || null}
        />

        <PasswordField
          id="reset-confirmPassword"
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          required
          value={form.confirmPassword}
          onChange={(e) => {
            const { value } = e.target;
            setForm((prev) => ({ ...prev, confirmPassword: value }));
            setErrors((prev) => {
              const copy = { ...prev };
              delete copy.confirmPassword;
              return copy;
            });
          }}
          error={errors.confirmPassword || null}
        />

        <PasswordStrengthMeter password={form.password} />

        <Button type="submit" fullWidth loading={submitting} icon={KeyRound}>
          {submitting ? 'Updating password…' : 'Update password'}
        </Button>

        <button
          type="button"
          onClick={() => navigate('/login', { replace: true })}
          className="inline-flex items-center gap-1.5 min-h-[44px] text-[13px] font-medium text-[#9AA3B2] hover:text-[#E6E9EF]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to sign in
        </button>
      </form>
    </AuthLayout>
  );
}
