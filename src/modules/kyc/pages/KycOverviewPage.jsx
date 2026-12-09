import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Circle, TriangleAlert } from 'lucide-react';
import { useKycStore } from '../store/useKycStore';
import { KYC_STATUS, KYC_STATUS_META } from '../constants/kycConstants';
import { computeCompletionPercent, computeStepCompletion, getNextAction } from '../utils/kycProgress';
import { getKycAccess } from '../policy/kycAccessPolicy';
import { KycStatusBadge } from '../components/KycStatusBadge';
import { KycTimeline } from '../components/KycTimeline';
import { ProgressBar } from '../../shared/ui/ProgressBar';
import { Button } from '../../shared/ui/Button';
import { DemoNotice } from '../../shared/ui/DemoNotice';
import { LoadingState } from '../../../components/common/LoadingState';
import { formatDateTimeCompact } from '../../../utils/formatters';

const HEADING = {
  NOT_STARTED: 'Begin account verification',
  IN_PROGRESS: 'Verification in progress',
  SUBMITTED: 'Application submitted',
  UNDER_REVIEW: 'Application under review',
  ACTION_REQUIRED: 'Correction required',
  APPROVED: 'Verification approved (simulated)',
  REJECTED: 'Application rejected (simulated)',
};

export function KycOverviewPage() {
  const profile = useKycStore((s) => s.profile);
  const loading = useKycStore((s) => s.loading);
  const navigate = useNavigate();

  if (loading && !profile) {
    return (
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px]">
        <LoadingState label="Loading KYC overview…" rows={4} />
      </div>
    );
  }

  if (!profile) return null;

  const status = profile.status;
  const meta = KYC_STATUS_META[status] || KYC_STATUS_META[KYC_STATUS.NOT_STARTED];
  const access = getKycAccess(status);
  const completion = computeStepCompletion(profile);
  const percent = computeCompletionPercent(profile);
  const next = getNextAction(profile);
  const completedCount = completion.filter((s) => s.complete).length;

  const primaryLabel =
    next.type === 'status' ? (status === KYC_STATUS.APPROVED ? 'View verified status' : 'View review status') : 'Continue Verification';

  return (
    <div className="space-y-4">
      <section className="bg-[#12161D] border border-[#232833] rounded-[8px] p-5" aria-labelledby="kyc-overview-heading">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <KycStatusBadge status={status} />
              {profile.submission && (
                <span className="text-[12px] text-[#9AA3B2] tabular-nums-mono">
                  Reference {profile.submission.reference}
                </span>
              )}
            </div>
            <h2 id="kyc-overview-heading" className="mt-2.5 text-[18px] font-bold text-[#E6E9EF] leading-tight">
              {HEADING[status] || meta.label}
            </h2>
            <p className="mt-1 text-[13px] text-[#9AA3B2] leading-[19px]">{meta.description}</p>
            {profile.submission && (
              <p className="mt-2 text-[12px] text-[#9AA3B2] tabular-nums-mono">
                Submitted {formatDateTimeCompact(profile.submission.submittedAt)} · version {profile.submission.version}
                {profile.resubmissionCount > 0 ? ` · ${profile.resubmissionCount} resubmission${profile.resubmissionCount === 1 ? '' : 's'}` : ''}
              </p>
            )}
            {profile.review?.decision === KYC_STATUS.ACTION_REQUIRED && (
              <p className="mt-2 text-[12px] text-[#F5A524]">
                Next required action: correct the {completion.find((s) => s.id === profile.review.affectedSection)?.label || 'flagged'} section.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 shrink-0 sm:items-end">
            <Button icon={ArrowRight} onClick={() => navigate(next.path)}>
              {primaryLabel}
            </Button>
            <Link
              to="/kyc/status"
              className="min-h-[44px] inline-flex items-center text-[13px] font-medium text-[#4C8DFF] hover:underline"
            >
              Open status screen
            </Link>
          </div>
        </div>

        <div className="mt-5">
          <ProgressBar
            label={`Verification completion · ${completedCount} of ${completion.length} sections complete`}
            value={percent}
            tone={percent >= 100 ? 'success' : 'accent'}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-[#12161D] border border-[#232833] rounded-[8px]" aria-labelledby="kyc-steps-heading">
          <header className="px-5 py-3.5 border-b border-[#232833]">
            <h3 id="kyc-steps-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
              Verification steps
            </h3>
          </header>
          <ul className="divide-y divide-[#232833]">
            {completion.map((step) => {
              const Icon = step.complete ? Check : step.actionRequired ? TriangleAlert : Circle;
              const iconCls = step.complete ? 'text-[#3DD68C]' : step.actionRequired ? 'text-[#F5A524]' : 'text-[#9AA3B2]';
              return (
                <li key={step.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className={`w-4 h-4 mt-1 shrink-0 ${iconCls}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#E6E9EF]">{step.label}</p>
                      <p className={`text-[11px] ${step.complete ? 'text-[#3DD68C]' : step.actionRequired ? 'text-[#F5A524]' : 'text-[#9AA3B2]'}`}>
                        {step.complete
                          ? 'Complete'
                          : step.actionRequired
                          ? 'Action required — reviewer requested a correction'
                          : step.missing.length > 0
                          ? `Pending · ${step.missing.length} item${step.missing.length === 1 ? '' : 's'} outstanding`
                          : 'Pending'}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={step.path}
                    className="min-h-[44px] shrink-0 inline-flex items-center gap-1 text-[12px] font-medium text-[#4C8DFF] hover:underline"
                  >
                    {step.complete ? 'View' : 'Open'}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="bg-[#12161D] border border-[#232833] rounded-[8px]" aria-labelledby="kyc-timeline-heading">
          <header className="px-5 py-3.5 border-b border-[#232833] flex items-center justify-between gap-2">
            <h3 id="kyc-timeline-heading" className="text-[14px] font-semibold text-[#E6E9EF]">
              KYC timeline
            </h3>
            <span className="text-[11px] text-[#9AA3B2]">Newest first</span>
          </header>
          <div className="px-5 py-4">
            <KycTimeline events={profile.timeline} />
          </div>
        </section>
      </div>

      <DemoNotice title="Simulated verification" tone="warning">
        Verification statuses, reviewer decisions and document handling in this workspace are simulated by a
        frontend mock service. No identity documents or personal information are transmitted to any provider,
        and a completed step never implies that anything has been verified.
        {access.redirectTo ? ` Sections are locked while the application is ${meta.label.toLowerCase()}.` : ''}
      </DemoNotice>
    </div>
  );
}
