import { useState } from 'react';
import { Button } from '../../shared/ui/Button';
import { PasswordField } from '../../shared/ui/PasswordField';
import { PasswordStrengthMeter } from '../../auth/components/PasswordStrengthMeter';
import { useSecurityStore } from '../store/useSecurityStore';
import { useAppToast } from '../../shared/feedback/useAppToast';

const SERVICE_MESSAGES = {
  INVALID_CURRENT_PASSWORD: 'Current password is incorrect.',
  SESSION_NOT_FOUND: 'Your session has expired. Please sign in again.',
};

/** Prefer the service's specific policy reason (it states the exact rule that failed). */
function describeFailure(res) {
  if (!res) return 'Could not change the password.';
  if (SERVICE_MESSAGES[res.code]) return SERVICE_MESSAGES[res.code];
  return res.message || 'Could not change the password.';
}

const CARD_BASE = 'rounded-[8px] border border-[#232833] bg-[#12161D]';

export default function ChangePasswordCard({ sessionId }) {
  const [fields, setFields] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const changePassword = useSecurityStore((s) => s.changePassword);
  const saving = useSecurityStore((s) => s.saving);
  const toast = useAppToast();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!fields.current) nextErrors.current = 'Enter your current password.';
    if (!fields.next) nextErrors.next = 'Enter a new password.';
    if (fields.next !== fields.confirm) nextErrors.confirm = 'New passwords do not match.';
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;

    const res = await changePassword({ sessionId, currentPassword: fields.current, newPassword: fields.next });
    if (res.ok) {
      toast.success('Password updated', 'Simulated — no credentials were changed on any server.');
      setFields({ current: '', next: '', confirm: '' });
    } else {
      setFormError(describeFailure(res));
    }
  };

  return (
    <section className={CARD_BASE} aria-labelledby="change-password-heading">
      <div className="border-b border-[#232833] px-4 py-3">
        <h3 id="change-password-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
          Change password
        </h3>
        <p className="mt-0.5 text-[12px] text-[#9AA3B2]">
          Minimum 10 characters with at least three character classes. Simulated — nothing is sent to a server.
        </p>
      </div>
      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-4 px-4 py-4 md:grid-cols-3">
        <PasswordField
          id="sec-current-password"
          label="Current password"
          value={fields.current}
          onChange={(e) => setFields((f) => ({ ...f, current: e.target.value }))}
          error={errors.current}
          autoComplete="current-password"
        />
        <PasswordField
          id="sec-new-password"
          label="New password"
          value={fields.next}
          onChange={(e) => setFields((f) => ({ ...f, next: e.target.value }))}
          error={errors.next}
          hint="At least 10 characters, 3 character classes."
          autoComplete="new-password"
        />
        <PasswordField
          id="sec-confirm-password"
          label="Confirm new password"
          value={fields.confirm}
          onChange={(e) => setFields((f) => ({ ...f, confirm: e.target.value }))}
          error={errors.confirm}
          autoComplete="new-password"
        />
        <div className="md:col-span-3">
          <PasswordStrengthMeter password={fields.next} />
        </div>
        {formError ? (
          <div role="alert" className="rounded-[8px] border border-[#FF7A6E]/40 bg-[#FF7A6E]/10 px-3 py-2 text-[13px] text-[#FF7A6E] md:col-span-3">
            {formError}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-3 md:col-span-3">
          <Button type="submit" variant="primary" loading={saving} disabled={saving}>
            Update password
          </Button>
          <span className="text-[12px] text-[#9AA3B2]">Demo: the current password is the one you signed in with.</span>
        </div>
      </form>
    </section>
  );
}
