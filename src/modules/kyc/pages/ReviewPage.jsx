import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Image, Lock, Pencil, Send } from 'lucide-react';
import { useKycStore } from '../store/useKycStore';
import { ADDRESS_PROOF_TYPES, BANK_ACCOUNT_TYPES, BANK_PROOF_TYPES, COUNTRIES, IDENTITY_DOCUMENT_TYPES, KYC_DOCUMENT_CATEGORIES, KYC_REVIEW_STEP, DECLARATION_PLACEHOLDER, TERMS_PLACEHOLDER } from '../constants/kycConstants';
import { computeStepCompletion, canSubmit } from '../utils/kycProgress';
import { getKycAccess } from '../policy/kycAccessPolicy';
import { countryMeta } from '../utils/kycValidation';
import { formatBytes } from '../utils/kycValidation';
import { maskAccountNumber, maskDocumentNumber, maskMobile } from '../utils/masking';
import { KycSectionCard } from '../components/KycSectionCard';
import { KycStatusBadge } from '../components/KycStatusBadge';
import { Button } from '../../shared/ui/Button';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { DemoNotice } from '../../shared/ui/DemoNotice';
import { useAppToast } from '../../shared/feedback/useAppToast';
import { LoadingState } from '../../../components/common/LoadingState';
import { formatDateTimeCompact } from '../../../utils/formatters';

const CATEGORY_LABEL = {
  [KYC_DOCUMENT_CATEGORIES.IDENTITY]: 'Identity document',
  [KYC_DOCUMENT_CATEGORIES.ADDRESS]: 'Address proof',
  [KYC_DOCUMENT_CATEGORIES.BANK]: 'Bank proof',
};

function SummaryRow({ label, value, mono = false, muted = false }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 border-b border-[#1B2029] last:border-0">
      <dt className="text-[12px] text-[#9AA3B2] shrink-0">{label}</dt>
      <dd
        className={`text-[12px] text-right min-w-0 break-words ${mono ? 'tabular-nums-mono' : ''} ${
          muted ? 'text-[#9AA3B2]' : 'text-[#E6E9EF] font-medium'
        }`}
      >
        {value || '—'}
      </dd>
    </div>
  );
}

function formatDob(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function docFor(documents, category) {
  return (documents || []).find((d) => d.category === category) || null;
}

function sectionRows(stepId, data, documents) {
  if (!data) return [];
  if (stepId === 'personalDetails') {
    const residence = countryMeta(data.countryOfResidence);
    return [
      { label: 'Full legal name', value: data.fullName },
      { label: 'Date of birth', value: formatDob(data.dateOfBirth) },
      { label: 'Email address', value: data.email, mono: true },
      { label: 'Mobile number', value: maskMobile(data.mobile, residence.dialCode), mono: true },
      { label: 'Country of residence', value: residence.label },
      { label: 'Nationality', value: countryMeta(data.nationality).label },
      { label: 'Residential address', value: data.residentialAddress },
    ];
  }
  if (stepId === 'identityDetails') {
    const doc = docFor(documents, KYC_DOCUMENT_CATEGORIES.IDENTITY);
    return [
      { label: 'Document type', value: IDENTITY_DOCUMENT_TYPES.find((t) => t.value === data.documentType)?.label || data.documentType },
      { label: 'Document number', value: maskDocumentNumber(data.documentNumber), mono: true },
      { label: 'Uploaded file', value: doc ? `${doc.fileName} · ${formatBytes(doc.fileSize)}` : 'Not uploaded', muted: !doc },
    ];
  }
  if (stepId === 'addressDetails') {
    const doc = docFor(documents, KYC_DOCUMENT_CATEGORIES.ADDRESS);
    return [
      { label: 'Address line 1', value: data.line1 },
      { label: 'Address line 2', value: data.line2 || '—', muted: !data.line2 },
      { label: 'City', value: data.city },
      { label: 'State / region', value: data.state },
      { label: 'Postal code', value: data.postalCode, mono: true },
      { label: 'Country', value: countryMeta(data.country).label },
      { label: 'Proof type', value: ADDRESS_PROOF_TYPES.find((t) => t.value === data.proofType)?.label || data.proofType },
      { label: 'Uploaded file', value: doc ? `${doc.fileName} · ${formatBytes(doc.fileSize)}` : 'Not uploaded', muted: !doc },
    ];
  }
  if (stepId === 'bankDetails') {
    const doc = docFor(documents, KYC_DOCUMENT_CATEGORIES.BANK);
    return [
      { label: 'Account holder', value: data.accountHolderName },
      { label: 'Bank name', value: data.bankName },
      { label: 'Account number', value: maskAccountNumber(data.accountNumber), mono: true },
      { label: 'IFSC code', value: data.ifsc, mono: true },
      { label: 'Account type', value: BANK_ACCOUNT_TYPES.find((t) => t.value === data.accountType)?.label || data.accountType },
      { label: 'Proof type', value: doc ? (BANK_PROOF_TYPES.find((t) => t.value === doc.documentType)?.label || doc.documentTypeLabel) : '—' },
      { label: 'Uploaded file', value: doc ? `${doc.fileName} · ${formatBytes(doc.fileSize)}` : 'Not uploaded', muted: !doc },
    ];
  }
  return [];
}

function StateChip({ complete, actionRequired }) {
  if (actionRequired) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F5A524]/50 bg-[#F5A524]/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#F5A524]">
        <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#F5A524]" />
        Action required
      </span>
    );
  }
  if (complete) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3DD68C]/50 bg-[#3DD68C]/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#3DD68C]">
        <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#3DD68C]" />
        Complete
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#FF7A6E]/50 bg-[#FF7A6E]/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#FF7A6E]">
      <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#FF7A6E]" />
      Incomplete
    </span>
  );
}

export function ReviewPage() {
  const profile = useKycStore((s) => s.profile);
  const loading = useKycStore((s) => s.loading);
  const submitting = useKycStore((s) => s.submitting);
  const submitKyc = useKycStore((s) => s.submitKyc);
  const navigate = useNavigate();
  const toast = useAppToast();

  const [accepted, setAccepted] = useState(Boolean(profile?.declarations?.accepted));
  const [terms, setTerms] = useState(Boolean(profile?.declarations?.termsAccepted));
  const [submitError, setSubmitError] = useState(null);

  if (loading && !profile) {
    return (
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px]">
        <LoadingState label="Loading review…" rows={4} />
      </div>
    );
  }

  if (!profile) return null;

  const status = profile.status;
  const access = getKycAccess(status);
  const completion = computeStepCompletion(profile);
  const gate = canSubmit(profile);
  const documents = profile.documents || [];
  const locked = !access.allowKycEditing || !access.allowSubmission;

  const missingSections = completion.filter((s) => !s.complete).map((s) => s.label);
  const sectionsComplete = gate.incompleteSections.length === 0;
  const canSubmitNow = sectionsComplete && accepted && terms && !submitting && !locked;

  const handleSubmit = async () => {
    setSubmitError(null);
    const res = await submitKyc({ declarations: { accepted, termsAccepted: terms } });
    if (!res.ok) {
      setSubmitError(res.message || 'Could not submit the application.');
      return;
    }
    toast.success('KYC submitted (simulated)', `Reference ${res.reference} recorded. Status is now Under review.`);
    navigate('/kyc/status', { state: { justSubmitted: true } });
  };

  return (
    <div className="space-y-4">
      {locked && (
        <NoticeBanner tone="info" title="Sections locked">
          The application is {status === 'SUBMITTED' ? 'submitted' : status === 'APPROVED' ? 'approved' : 'under review'} — editing is
          disabled until a reviewer decision is recorded.{' '}
          <Link to="/kyc/status" className="font-semibold text-[#4C8DFF] hover:underline">
            Open status screen
          </Link>
        </NoticeBanner>
      )}

      {completion.map((step, index) => {
        const data = profile[step.id];
        const rows = sectionRows(step.id, data, documents);
        return (
          <section key={step.id} className="bg-[#12161D] border border-[#232833] rounded-[8px]" aria-labelledby={`review-${step.id}`}>
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-3.5 border-b border-[#232833]">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4C8DFF] tabular-nums-mono">Section {index + 1}</p>
                <h3 id={`review-${step.id}`} className="text-[14px] font-semibold text-[#E6E9EF]">
                  {step.label}
                </h3>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <StateChip complete={step.complete} actionRequired={step.actionRequired} />
                {access.allowKycEditing ? (
                  <Link
                    to={step.path}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[12px] font-medium text-[#E6E9EF] transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    {data ? 'Edit' : 'Fill in'}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#9AA3B2] min-h-[44px]">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Locked
                  </span>
                )}
              </div>
            </header>
            <div className="px-5 py-3">
              {rows.length > 0 ? (
                <dl>
                  {rows.map((row) => (
                    <SummaryRow key={row.label} {...row} />
                  ))}
                </dl>
              ) : (
                <p className="text-[12px] text-[#9AA3B2]">Not provided yet.</p>
              )}
              {!step.complete && step.missing.length > 0 && (
                <div className="mt-3 rounded-[8px] border border-[#F5A524]/40 bg-[#F5A524]/10 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#F5A524]">Outstanding items</p>
                  <ul className="mt-1.5 list-disc pl-4 space-y-0.5">
                    {step.missing.map((item) => (
                      <li key={item} className="text-[12px] text-[#E6E9EF] leading-[17px]">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        );
      })}

      <section className="bg-[#12161D] border border-[#232833] rounded-[8px]" aria-labelledby="review-documents">
        <header className="px-5 py-3.5 border-b border-[#232833] flex items-center justify-between gap-2">
          <h3 id="review-documents" className="text-[14px] font-semibold text-[#E6E9EF]">
            Documents ({documents.length})
          </h3>
          <span className="text-[11px] text-[#9AA3B2]">Metadata only — file contents are not stored</span>
        </header>
        {documents.length === 0 ? (
          <p className="px-5 py-4 text-[12px] text-[#9AA3B2]">No documents uploaded yet.</p>
        ) : (
          <ul className="divide-y divide-[#232833]">
            {documents.map((doc) => {
              const Icon = doc.previewKind === 'image' ? Image : FileText;
              return (
                <li key={doc.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className="w-4 h-4 text-[#9AA3B2] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#E6E9EF] truncate">{doc.documentTypeLabel}</p>
                      <p className="text-[11px] text-[#9AA3B2] tabular-nums-mono truncate">
                        {CATEGORY_LABEL[doc.category]} · {doc.fileName} · {formatBytes(doc.fileSize)} · {formatDateTimeCompact(doc.uploadedAt)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-[4px] border border-[#4C8DFF]/40 bg-[#4C8DFF]/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#4C8DFF]">
                    Simulated · not verified
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <KycSectionCard
        stepIndex={5}
        stepCount={5}
        title={KYC_REVIEW_STEP.label}
        description="Confirm the information above, accept the declarations and submit the application for review."
        onBack={() => navigate('/kyc')}
        onSave={handleSubmit}
        saving={submitting}
        saveLabel={submitting ? 'Submitting…' : 'Submit KYC'}
        saveDisabled={!canSubmitNow}
        saveIcon={Send}
      >
        <div className="space-y-2.5">
          <label className="min-h-[44px] flex items-start gap-3 cursor-pointer p-3 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28]/70">
            <input
              type="checkbox"
              className="mt-1 w-4 h-4 accent-[#4C8DFF] cursor-pointer"
              checked={accepted}
              disabled={locked}
              aria-describedby="kyc-declaration-text"
              onChange={(e) => setAccepted(e.target.checked)}
            />
            <span id="kyc-declaration-text" className="text-[12px] leading-[17px] text-[#E6E9EF]">
              {DECLARATION_PLACEHOLDER}
            </span>
          </label>
          <label className="min-h-[44px] flex items-start gap-3 cursor-pointer p-3 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28]/70">
            <input
              type="checkbox"
              className="mt-1 w-4 h-4 accent-[#4C8DFF] cursor-pointer"
              checked={terms}
              disabled={locked}
              aria-describedby="kyc-terms-text"
              onChange={(e) => setTerms(e.target.checked)}
            />
            <span id="kyc-terms-text" className="text-[12px] leading-[17px] text-[#E6E9EF]">
              {TERMS_PLACEHOLDER}
            </span>
          </label>
        </div>

        {submitError && (
          <NoticeBanner tone="danger" role="alert" title="Submission blocked">
            {submitError}
          </NoticeBanner>
        )}

        {!canSubmitNow && !submitting && !locked && (
          <div className="rounded-[8px] border border-[#232833] bg-[#0E1116] p-3 text-[12px] leading-[17px] text-[#9AA3B2]">
            <p className="font-semibold text-[#E6E9EF]">Before you can submit:</p>
            <ul className="mt-1 list-disc pl-4 space-y-0.5">
              {missingSections.length > 0 && <li>Complete: {missingSections.join(', ')}</li>}
              {!accepted && <li>Accept the accuracy declaration</li>}
              {!terms && <li>Acknowledge the terms placeholder</li>}
            </ul>
          </div>
        )}

        <DemoNotice title="Simulated submission" tone="warning">
          Submitting records the application in the frontend mock only and sets the status to Under review. No
          identity documents or personal information are transmitted to a verification provider.
        </DemoNotice>

        <div className="flex items-center gap-2 text-[11px] text-[#9AA3B2]">
          <KycStatusBadge status={status} size="sm" />
          <span>Current status</span>
        </div>
      </KycSectionCard>
    </div>
  );
}
