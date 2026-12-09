import React, { useEffect, useMemo } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useKycStore } from '../store/useKycStore';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { getKycAccess } from '../policy/kycAccessPolicy';
import { computeCompletionPercent, computeStepCompletion, getNextAction } from '../utils/kycProgress';
import { KYC_REVIEW_STEP, KYC_STATUS } from '../constants/kycConstants';
import { PageHeader } from '../../../components/common/PageHeader';
import { LoadingState } from '../../../components/common/LoadingState';
import { KycStatusBadge } from './KycStatusBadge';
import { KycStepper } from './KycStepper';
import { ProgressBar } from '../../shared/ui/ProgressBar';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { DemoNotice } from '../../shared/ui/DemoNotice';

/**
 * Authenticated KYC workspace: loads the profile once, derives stepper state from the
 * centralized progress calculator, applies the centralized access policy (locked sections
 * redirect to the status screen) and renders the active step page.
 */
export function KycLayout() {
  const location = useLocation();
  const email = useAuthStore((s) => s.user?.email);
  const profile = useKycStore((s) => s.profile);
  const loading = useKycStore((s) => s.loading);
  const ensureLoaded = useKycStore((s) => s.ensureLoaded);

  useEffect(() => {
    ensureLoaded({ defaultEmail: email });
  }, [ensureLoaded, email]);

  const pathname = location.pathname;
  const status = profile?.status || KYC_STATUS.NOT_STARTED;
  const access = getKycAccess(status);
  const isStepRoute = pathname !== '/kyc' && pathname !== '/kyc/status';

  const { steps, percent, nextAction } = useMemo(() => {
    if (!profile) return { steps: [], percent: 0, nextAction: null };
    const completion = computeStepCompletion(profile);
    const allComplete = completion.every((s) => s.complete);
    const next = getNextAction(profile);
    const activePath = pathname === '/kyc' ? next.path : pathname;
    const entries = completion.map((s) => ({
      id: s.id,
      label: s.label,
      shortLabel: s.shortLabel,
      path: s.path,
      state: s.complete ? 'complete' : activePath === s.path ? 'current' : 'pending',
      actionRequired: s.actionRequired,
    }));
    entries.push({
      id: KYC_REVIEW_STEP.id,
      label: KYC_REVIEW_STEP.label,
      shortLabel: KYC_REVIEW_STEP.shortLabel,
      path: KYC_REVIEW_STEP.path,
      state: allComplete ? (activePath === KYC_REVIEW_STEP.path ? 'current' : 'pending') : 'pending',
      actionRequired: false,
    });
    return { steps: entries, percent: computeCompletionPercent(profile), nextAction: next };
  }, [profile, pathname]);

  if (!loading && profile && isStepRoute && !access.allowKycEditing) {
    return <Navigate to={access.redirectTo || '/kyc/status'} replace />;
  }

  const progressTone = percent >= 100 ? 'success' : percent >= 50 ? 'accent' : 'accent';

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="KYC Verification"
        subtitle="Account verification for the control terminal — simulated frontend workflow, no documents are transmitted."
        actions={
          profile ? (
            <>
              <KycStatusBadge status={status} />
              {profile.submission && (
                <span className="text-[12px] text-[#9AA3B2] tabular-nums-mono whitespace-nowrap">
                  Ref {profile.submission.reference}
                </span>
              )}
              {pathname !== '/kyc/status' && (
                <Link
                  to="/kyc/status"
                  className="min-h-[44px] inline-flex items-center px-3 rounded-[8px] border border-[#232833] bg-[#12161D] hover:bg-[#1A1F28] text-[13px] font-medium text-[#E6E9EF] transition-colors"
                >
                  Status &amp; timeline
                </Link>
              )}
            </>
          ) : null
        }
      />

      {profile && access.notice && (
        <NoticeBanner tone={access.notice.tone} title={access.notice.title}>
          {access.notice.text}
        </NoticeBanner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-4 items-start">
        <div className="space-y-3">
          <div className="bg-[#12161D] border border-[#232833] rounded-[8px] p-3">
            <ProgressBar label="Verification progress" value={percent} tone={progressTone} />
            <div className="mt-3">
              <KycStepper steps={steps} orientation="vertical" />
            </div>
            <KycStepper steps={steps} orientation="horizontal" completionPercent={percent} />
          </div>
          <div className="hidden lg:block">
            <DemoNotice title="Simulated verification">
              Documents are previewed locally and never uploaded. Completion here does not mean any identity
              has been verified.
            </DemoNotice>
          </div>
        </div>

        <div className="min-w-0">
          {loading && !profile ? (
            <div className="bg-[#12161D] border border-[#232833] rounded-[8px]">
              <LoadingState label="Loading KYC profile…" rows={4} />
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </div>
    </div>
  );
}
