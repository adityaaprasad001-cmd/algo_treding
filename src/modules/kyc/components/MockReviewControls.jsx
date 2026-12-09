import React, { useState } from 'react';
import { CheckCircle2, FlaskConical, RotateCcw, TriangleAlert, XCircle } from 'lucide-react';
import { useKycStore } from '../store/useKycStore';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { KYC_STATUS } from '../constants/kycConstants';
import { useAppToast } from '../../shared/feedback/useAppToast';
import { Button } from '../../shared/ui/Button';
import { ConfirmationDialog } from '../../../components/dialogs/ConfirmationDialog';

/**
 * Demo-only reviewer simulation so every KYC status can be reached from the frontend.
 * Calls the service through the store (`applyMockReview`) — no business logic here.
 */
export function MockReviewControls({ className = '' }) {
  const status = useKycStore((s) => s.profile?.status);
  const applyMockReview = useKycStore((s) => s.applyMockReview);
  const resetDemo = useKycStore((s) => s.resetDemo);
  const accountEmail = useAuthStore((s) => s.user?.email);
  const toast = useAppToast();
  const [busy, setBusy] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const canDecide = status === KYC_STATUS.SUBMITTED || status === KYC_STATUS.UNDER_REVIEW;
  const canQueue = status === KYC_STATUS.UNDER_REVIEW;

  const run = async (key, outcome, payload, successText) => {
    setBusy(key);
    const res = await applyMockReview(outcome, payload);
    setBusy(null);
    if (res.ok) toast.info('Mock reviewer decision applied', successText);
    else toast.error('Mock review failed', res.message);
  };

  const handleReset = async () => {
    setConfirmReset(false);
    setBusy('reset');
    await resetDemo({ defaultEmail: accountEmail });
    setBusy(null);
    toast.info('KYC demo reset', 'Profile restored to the initial not-started state.');
  };

  return (
    <div className={`rounded-[8px] border border-[#4C8DFF]/40 bg-[#4C8DFF]/10 p-3.5 ${className}`} role="region" aria-label="Mock reviewer simulation">
      <div className="flex items-start gap-2.5">
        <FlaskConical className="w-4 h-4 text-[#4C8DFF] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 text-[12px] leading-[17px]">
          <p className="font-semibold uppercase tracking-[0.04em] text-[#4C8DFF]">Mock reviewer simulation</p>
          <p className="mt-0.5 text-[#E6E9EF]">
            Demo control: the real review decision will come from the verification provider via the backend.
            Approvals or rejections applied here are simulated and carry no verification value.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {canQueue && (
          <Button variant="secondary" size="sm" loading={busy === 'queued'} onClick={() => run('queued', KYC_STATUS.SUBMITTED, {}, 'Application marked as queued (SUBMITTED).')}>
            Mark as queued (SUBMITTED)
          </Button>
        )}
        {canDecide && (
          <>
            <Button variant="success" size="sm" icon={CheckCircle2} loading={busy === 'approve'} onClick={() => run('approve', KYC_STATUS.APPROVED, {}, 'Simulated approval recorded.')}>
              Simulate approval
            </Button>
            <Button variant="secondary" size="sm" icon={TriangleAlert} loading={busy === 'action'} onClick={() => run('action', KYC_STATUS.ACTION_REQUIRED, { affectedSection: 'bankDetails' }, 'Correction requested for the bank section.')}>
              Request correction (bank)
            </Button>
            <Button variant="dangerOutline" size="sm" icon={XCircle} loading={busy === 'reject'} onClick={() => run('reject', KYC_STATUS.REJECTED, { affectedSection: 'identityDetails' }, 'Simulated rejection recorded.')}>
              Simulate rejection
            </Button>
          </>
        )}
        <Button variant="ghost" size="sm" icon={RotateCcw} loading={busy === 'reset'} onClick={() => setConfirmReset(true)}>
          Reset KYC demo
        </Button>
      </div>

      <ConfirmationDialog
        open={confirmReset}
        title="Reset KYC demo data?"
        description="All sections, documents, declarations and the review history will be cleared and the profile returns to Not started. This affects demo data only."
        confirmLabel="Reset demo data"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setConfirmReset(false)}
        onConfirm={handleReset}
      />
    </div>
  );
}
