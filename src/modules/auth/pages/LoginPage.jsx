import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, LogIn } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { AUTH_STATUS } from '../constants/authConstants';
import { validateLoginForm, sanitizeReturnTo, firstErrorMessage } from '../utils/authValidation';
import { AuthLayout } from '../components/AuthLayout';
import { TextField } from '../../shared/ui/TextField';
import { PasswordField } from '../../shared/ui/PasswordField';
import { Button } from '../../shared/ui/Button';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { DemoNotice } from '../../shared/ui/DemoNotice';
import { MOCK_CREDENTIALS } from '../constants/authConstants';

const EXPIRY_TEXT = {
  idle: 'after a period of inactivity',
  absolute: 'at the end of its maximum lifetime',
  simulated: 'by the simulated expiry control',
};

export function LoginPage() {
  const status = useAuthStore((s) => s.status);
  const error = useAuthStore((s) => s.error);
  const expiredReason = useAuthStore((s) => s.expiredReason);
  const login = useAuthStore((s) => s.login);

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = sanitizeReturnTo(params.get('returnTo'), '/');

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});

  const submitting = status === AUTH_STATUS.AUTHENTICATING;

  useEffect(() => {
    if (status === AUTH_STATUS.AUTHENTICATED) {
      navigate(returnTo, { replace: true });
    }
  }, [status, navigate, returnTo]);

  const update = (field) => (e) => {
    const { value } = e.target;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateLoginForm(form);
    setErrors(validationErrors);
    const firstKey = Object.keys(validationErrors)[0];
    if (firstKey) {
      document.getElementById(`login-${firstKey}`)?.focus();
      return;
    }
    const res = await login(form);
    if (!res.ok) return;
    if (res.stage === 'mfa_required') {
      const query = returnTo !== '/' ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
      navigate(`/login/mfa${query}`, { replace: true });
    } else {
      navigate(returnTo, { replace: true });
    }
  };

  const showExpired = expiredReason && expiredReason !== 'logout' && status !== AUTH_STATUS.AUTHENTICATING;
  const showSignedOut = expiredReason === 'logout' && status !== AUTH_STATUS.AUTHENTICATING;

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Use your owner credentials to access the trading control terminal."
    >
      <div className="space-y-4">
        {showExpired && (
          <NoticeBanner tone="warning" icon={Clock} role="alert" title="Your session has expired">
            The previous session ended {EXPIRY_TEXT[expiredReason] || 'unexpectedly'}. Sign in again to continue —
            no trading action was triggered.
          </NoticeBanner>
        )}
        {showSignedOut && (
          <NoticeBanner tone="info" icon={LogIn}>
            You have been signed out. Sign in again to return to the terminal.
          </NoticeBanner>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <TextField
            id="login-email"
            name="username"
            label="Email address"
            type="email"
            autoComplete="username"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            required
            value={form.email}
            onChange={update('email')}
            error={errors.email || null}
          />

          <PasswordField
            id="login-password"
            name="password"
            label="Password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={update('password')}
            error={errors.password || null}
            labelAction={
              <Link
                to="/forgot-password"
                className="inline-flex items-center min-h-[44px] -my-3.5 text-[12px] font-medium text-[#4C8DFF] hover:underline whitespace-nowrap"
              >
                Forgot password?
              </Link>
            }
          />

          {error && status === AUTH_STATUS.UNAUTHENTICATED && (
            <div
              role="alert"
              className="rounded-[8px] border border-[#FF7A6E]/40 bg-[#FF7A6E]/10 px-3.5 py-2.5 text-[13px] text-[#E6E9EF]"
            >
              <span className="font-semibold text-[#FF7A6E]">Sign-in failed.</span> {error.message}
            </div>
          )}

          <Button type="submit" fullWidth loading={submitting} icon={LogIn}>
            {submitting ? 'Signing in…' : 'Sign In'}
          </Button>
        </form>

        <p className="text-[12px] leading-[17px] text-[#9AA3B2]">
          Access is limited to the account owner. Accounts are provisioned by the operator — there is no public
          sign-up.
        </p>

        <DemoNotice title="Demo credentials">
          <span className="tabular-nums-mono">{MOCK_CREDENTIALS.email}</span> /{' '}
          <span className="tabular-nums-mono">{MOCK_CREDENTIALS.password}</span>. The MFA demo code is shown on the
          verification screen. Passwords and session tokens are never written to localStorage.
        </DemoNotice>
      </div>
    </AuthLayout>
  );
}
