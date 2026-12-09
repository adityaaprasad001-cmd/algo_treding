import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MailCheck, Send } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { validateForgotPasswordForm, firstErrorMessage } from '../utils/authValidation';
import { AuthLayout } from '../components/AuthLayout';
import { TextField } from '../../shared/ui/TextField';
import { Button } from '../../shared/ui/Button';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { DemoNotice } from '../../shared/ui/DemoNotice';

export function ForgotPasswordPage() {
  const requestPasswordReset = useAuthStore((s) => s.requestPasswordReset);
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [demoToken, setDemoToken] = useState(null);
  const [failure, setFailure] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForgotPasswordForm({ email });
    setErrors(validationErrors);
    if (firstErrorMessage(validationErrors)) {
      document.getElementById('forgot-email')?.focus();
      return;
    }
    setSubmitting(true);
    setFailure(null);
    try {
      const res = await requestPasswordReset(email);
      if (res.ok) {
        setSucceeded(true);
        setDemoToken(res.demoToken || null);
      } else {
        setFailure(res.message || 'Could not process the request. Try again.');
      }
    } catch {
      setFailure('Could not process the request. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (succeeded) {
    return (
      <AuthLayout title="Check your inbox" subtitle="If the address matches an owner account, a reset link is on its way.">
        <div className="space-y-4">
          <NoticeBanner tone="success" icon={MailCheck} role="status" title="Reset link requested">
            If an account exists for <span className="tabular-nums-mono">{email}</span>, a password reset link has
            been sent. The link expires in 30 minutes.
          </NoticeBanner>

          {demoToken ? (
            <DemoNotice title="Demo delivery">
              No email is actually sent in this frontend demo.{' '}
              <Link to={`/reset-password?token=${encodeURIComponent(demoToken)}`} className="font-semibold text-[#4C8DFF] hover:underline">
                Open the reset page with the demo link
              </Link>{' '}
              or{' '}
              <Link to="/reset-password?token=expired-demo-token" className="font-semibold text-[#4C8DFF] hover:underline">
                preview the expired-link state
              </Link>
              .
            </DemoNotice>
          ) : (
            <DemoNotice title="Demo delivery">
              No email is actually sent. That address is not provisioned in the demo account directory.
            </DemoNotice>
          )}

          <Button variant="secondary" fullWidth icon={ArrowLeft} onClick={() => navigate('/login', { replace: true })}>
            Return to sign in
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email and we'll send you a link to choose a new password."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          id="forgot-email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors({});
          }}
          error={errors.email || null}
        />

        {failure && (
          <NoticeBanner tone="danger" role="alert" title="Request failed">
            {failure}
          </NoticeBanner>
        )}

        <Button type="submit" fullWidth loading={submitting} icon={Send}>
          {submitting ? 'Sending…' : 'Send reset link'}
        </Button>

        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 min-h-[44px] text-[13px] font-medium text-[#9AA3B2] hover:text-[#E6E9EF]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Return to sign in
        </Link>
      </form>
    </AuthLayout>
  );
}
