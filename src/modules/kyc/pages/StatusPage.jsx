import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Circle, CircleDashed, FileSearch, LayoutDashboard, Send, ShieldCheck, ShieldX, TriangleAlert } from 'lucide-react';
import { useKycStore } from '../store/useKycStore';
import { DEMO_SUBMISSION_DISCLOSURE, KYC_STATUS, KYC_STATUS_META, KYC_STEPS } from '../constants/kycConstants';
import { computeStepCompletion, getNextAction } from '../utils/kycProgress';
import { getKycAccess } from '../policy/kycAccessPolicy';
import { KycStatusBadge } from '../components/KycStatusBadge';
import { KycTimeline } from '../components/KycTimeline';
import { MockReviewControls } from '../components/MockReviewControls';
import { Button } from '../../shared/ui/Button';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { LoadingState } from '../../../components/common/LoadingState';
import { formatDateTimeCompact } from '../../../utils/formatters';

const HERO_ICON = {
  NOT_STARTED: Circle,
  IN_PROGRESS: CircleDashed,
  SUBMITTED: Send,
  UNDER_REVIEW: FileSearch,
  ACTION_REQUIRED: TriangleAlert,
  APPROVED: ShieldCheck,
  REJECTED: ShieldX,
};

function SubmissionCard({ profile, justSubmitted }) {
  if (!profile.submission) return null;
  const { submission } = profile;
  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden" aria-labelledby="kyc-submission-heading">
      <header className="px-5 py-3.5 border-b border-[#232833] flex flex-wrap items-center justify-between gap-2">
        <h3 id="kyc-submission-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
          {justSubmitted ? 'Submission confirmed' : 'Submission record'}
        </h3>
        <span className="text-[12px] text-[#9AA3B2] tabular-nums-mono">Application reference</span>
      </header>
      <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3">
          <p className="text-[11px] uppercase tracking-[0.04em] text-[#9AA3B2]">Reference</p>
          <p className="mt-1 text-[16px] font-semibold text-[#4C8DFF] tabular-nums-mono break-all">{submission.reference}</p>
        </div>
        <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3">
          <p className="text-[11px] uppercase tracking-[0.04em] text-[#9AA3B2]">Submitted</p>
          <p className="mt-1 text-[13px] font-medium text-[#E6E9EF] tabular-nums-mono">{formatDateTimeCompact(submission.submittedAt)}</p>
        </div>
        <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3">
          <p className="text-[11px] uppercase tracking-[0.04em] text-[#9AA3B2]">Version</p>
          <p className="mt-1 text-[13px] font-medium text-[#E6E9EF] tabular-nums-mono">
            v{submission.version}
            {profile.resubmissionCount > 0 ? ` · ${profile.resubmissionCount} resubmission${profile.resubmissionCount === 1 ? '' : 's'}` : ' · first submission'}
          </p>
        </div>
      </div>
      <div className="px-5 pb-4">
        <div role="note" className="rounded-[8px] border border-[#F5A524]/50 bg-[#F5A524]/15 px-3.5 py-3 text-[12px] leading-[17px] text-[#E6E9EF]">
          <span className="font-semibold text-[#F5A524]">{DEMO_SUBMISSION_DISCLOSURE}</span>
        </div>
      </div>
    </section>
  );
}

export function StatusPage() {
  const profile = useKycStore((s) => s.profile);
  const loading = useKycStore((s) => s.loading);
  const navigate = useNavigate();
  const location = useLocation();
  const justSubmitted = Boolean(location.state?.justSubmitted);

  if (loading && !profile) {
    return (
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px]">
        <LoadingState label="Loading KYC status…" rows={4} />
      </div>
    );
  }
  if (!profile) return null;

  const status = profile.status;
  const meta = KYC_STATUS_META[status] || KYC_STATUS_META[KYC_STATUS.NOT_STARTED];
  const access = getKycAccess(status);
  const Icon = HERO_ICON[status] || Circle;
  const completion = computeStepCompletion(profile);
  const next = getNextAction(profile);
  const affectedStep = KYC_STEPS.find((s) => s.id === profile.review?.affectedSection) || null;
  const remaining = completion.filter((s) => !s.complete);
  const showMockControls = status !== KYC_STATUS.NOT_STARTED && status !== KYC_STATUS.IN_PROGRESS;

  const iconTone = {
    neutral: 'text-[#9AA3B2] border-[#232833] bg-[#1A1F28]',
    info: 'text-[#4C8DFF] border-[#4C8DFF]/50 bg-[#4C8DFF]/15',
    warning: 'text-[#F5A524] border-[#F5A524]/50 bg-[#F5A524]/15',
    success: 'text-[#3DD68C] border-[#3DD68C]/50 bg-[#3DD68C]/15',
    danger: 'text-[#FF7A6E] border-[#FF7A6E]/50 bg-[#FF7A6E]/15',
  }[meta.tone] || 'text-[#9AA3B2] border-[#232833] bg-[#1A1F28]';

  const heroTitle = {
    NOT_STARTED: 'Verification not started',
    IN_PROGRESS: 'Verification in progress',
    SUBMITTED: 'Application submitted',
    UNDER_REVIEW: justSubmitted ? 'Submission received — under review' : 'Application under review',
    ACTION_REQUIRED: 'Correction required',
    APPROVED: 'Verification approved (simulated)',
    REJECTED: 'Application rejected (simulated)',
  }[status] || meta.label;

  const heroText = {
    SUBMITTED: 'Your application has been received and queued for review. You will be able to see the reviewer decision here.',
    UNDER_REVIEW: 'A reviewer is checking the submitted details. All sections are locked until a decision is recorded.',
    APPROVED: 'All sections were accepted by the simulated reviewer. This is a demo approval — no real KYC verification has taken place.',
    REJECTED: profile.review?.reason || meta.description,
    ACTION_REQUIRED: profile.review?.message || meta.description,
  }[status] || meta.description;

  return (
    <div className="space-y-4">
      <section className="bg-[#12161D] border border-[#232833] rounded-[8px] p-5" aria-labelledby="kyc-status-heading">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <span className={`w-12 h-12 rounded-[8px] border flex items-center justify-center shrink-0 ${iconTone}`}>
              <Icon className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <KycStatusBadge status={status} />
                {profile.submission && (
                  <span className="text-[12px] text-[#9AA3B2] tabular-nums-mono">{profile.submission.reference}</span>
                )}
              </div>
              <h2 id="kyc-status-heading" className="mt-2 text-[18px] font-bold text-[#E6E9EF] leading-tight">
                {heroTitle}
              </h2>
              <p className="mt-1 text-[13px] text-[#9AA3B2] leading-[19px]">{heroText}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 shrink-0 sm:items-end">
            {(status === KYC_STATUS.NOT_STARTED || status === KYC_STATUS.IN_PROGRESS) && (
              <Button icon={ArrowRight} onClick={() => navigate(next.path)}>
                {status === KYC_STATUS.NOT_STARTED ? 'Begin verification' : 'Continue Verification'}
              </Button>
            )}
            {status === KYC_STATUS.ACTION_REQUIRED && affectedStep && (
              <Button variant="secondary" icon={TriangleAlert} onClick={() => navigate(affectedStep.path)}>
                Correct {affectedStep.label.toLowerCase()}
              </Button>
            )}
            {status === KYC_STATUS.REJECTED && (
              <Button variant="secondary" icon={ArrowRight} onClick={() => navigate('/kyc/review')}>
                Review &amp; resubmit
              </Button>
            )}
            <Button variant="ghost" size="sm" icon={LayoutDashboard} onClick={() => navigate('/')}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </section>

      {justSubmitted && status === KYC_STATUS.UNDER_REVIEW && (
        <NoticeBanner tone="success" icon={Check} role="status" title="Application submitted successfully">
          Reference <span className="tabular-nums-mono">{profile.submission?.reference}</span> was recorded at{' '}
          <span className="tabular-nums-mono">{formatDateTimeCompact(profile.submission?.submittedAt)}</span>. Status is now Under review.
        </NoticeBanner>
      )}

      <SubmissionCard profile={profile} justSubmitted={justSubmitted} />

      {status === KYC_STATUS.IN_PROGRESS && (
        <section className="bg-[#12161D] border border-[#232833] rounded-[8px]" aria-labelledby="kyc-remaining-heading">
          <header className="px-5 py-3.5 border-b border-[#232833]">
            <h3 id="kyc-remaining-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
              Remaining steps ({remaining.length})
            </h3>
          </header>
          <ul className="divide-y divide-[#232833]">
            {completion.map((step) => (
              <li key={step.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {step.complete ? (
                    <Check className="w-4 h-4 text-[#3DD68C] shrink-0" aria-label="Complete" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#9AA3B2] shrink-0" aria-label="Pending" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#E6E9EF]">{step.label}</p>
                    {!step.complete && (
                      <p className="text-[11px] text-[#9AA3B2] truncate">{step.missing[0] || 'Pending'}</p>
                    )}
                  </div>
                </div>
                <Link to={step.path} className="min-h-[44px] inline-flex items-center text-[12px] font-medium text-[#4C8DFF] hover:underline shrink-0">
                  {step.complete ? 'View' : 'Open'}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {status === KYC_STATUS.ACTION_REQUIRED && profile.review && (
        <section className="bg-[#12161D] border border-[#F5A524]/50 rounded-[8px]" aria-labelledby="kyc-reviewer-heading">
          <header className="px-5 py-3.5 border-b border-[#F5A524]/30 flex items-center gap-2.5">
            <TriangleAlert className="w-4 h-4 text-[#F5A524]" aria-hidden="true" />
            <h3 id="kyc-reviewer-heading" className="text-[14px] font-semibold text-[#F5A524]">
              Reviewer note (simulated)
            </h3>
            <span className="ml-auto text-[11px] text-[#9AA3B2] tabular-nums-mono">{formatDateTimeCompact(profile.review.decidedAt)}</span>
          </header>
          <div className="px-5 py-4 space-y-3">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
              <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3">
                <dt className="text-[#9AA3B2]">Affected section</dt>
                <dd className="mt-0.5 font-medium text-[#E6E9EF]">{affectedStep?.label || profile.review.affectedSection}</dd>
              </div>
              <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3">
                <dt className="text-[#9AA3B2]">Correction action</dt>
                <dd className="mt-0.5 font-medium text-[#E6E9EF]">Update the section, then resubmit from Review</dd>
              </div>
            </dl>
            <p className="text-[13px] text-[#E6E9EF] leading-[19px]">{profile.review.reason}</p>
          </div>
        </section>
      )}

      {status === KYC_STATUS.REJECTED && profile.review && (
        <section className="bg-[#12161D] border border-[#FF7A6E]/50 rounded-[8px]" aria-labelledby="kyc-rejected-heading">
          <header className="px-5 py-3.5 border-b border-[#FF7A6E]/30 flex items-center gap-2.5">
            <ShieldX className="w-4 h-4 text-[#FF7A6E]" aria-hidden="true" />
            <h3 id="kyc-rejected-heading" className="text-[14px] font-semibold text-[#FF7A6E]">
              Rejection details (simulated)
            </h3>
            <span className="ml-auto text-[11px] text-[#9AA3B2] tabular-nums-mono">{formatDateTimeCompact(profile.review.decidedAt)}</span>
          </header>
          <div className="px-5 py-4 space-y-3">
            <p className="text-[13px] text-[#E6E9EF] leading-[19px]">{profile.review.reason}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
              <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3">
                <p className="text-[#9AA3B2]">Resubmission eligibility</p>
                <p className="mt-0.5 font-medium text-[#3DD68C]">
                  {profile.review.resubmissionAllowed === false ? 'Not eligible' : 'Eligible to resubmit'}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3">
                <p className="text-[#9AA3B2]">Resubmissions so far</p>
                <p className="mt-0.5 font-medium text-[#E6E9EF] tabular-nums-mono">{profile.resubmissionCount}</p>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#9AA3B2]">Next steps</p>
              <ol className="mt-1.5 list-decimal pl-4 space-y-1">
                {(access.nextSteps || []).map((stepText) => (
                  <li key={stepText} className="text-[12px] text-[#E6E9EF] leading-[17px]">
                    {stepText}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      {status === KYC_STATUS.APPROVED && (
        <NoticeBanner tone="warning" title="Simulated approval">
          This approval was produced by the frontend mock reviewer for demonstration. It is not a real KYC approval
          and does not represent verification by any provider.
        </NoticeBanner>
      )}

      {showMockControls && <MockReviewControls />}

      <section className="bg-[#12161D] border border-[#232833] rounded-[8px]" aria-labelledby="kyc-status-timeline">
        <header className="px-5 py-3.5 border-b border-[#232833] flex items-center justify-between gap-2">
          <h3 id="kyc-status-timeline" className="text-[14px] font-semibold text-[#E6E9EF]">
            KYC timeline
          </h3>
          <Link to="/kyc" className="min-h-[44px] inline-flex items-center gap-1 text-[12px] font-medium text-[#4C8DFF] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to overview
          </Link>
        </header>
        <div className="px-5 py-4">
          <KycTimeline events={profile.timeline} />
        </div>
      </section>
    </div>
  );
}
