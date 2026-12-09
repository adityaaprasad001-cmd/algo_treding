import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useKycStore } from '../store/useKycStore';
import { useSectionDraft } from '../hooks/useSectionDraft';
import { IDENTITY_DOCUMENT_TYPES, KYC_DOCUMENT_CATEGORIES, KYC_REQUIREMENTS } from '../constants/kycConstants';
import { KycSectionCard } from '../components/KycSectionCard';
import { DocumentUpload } from '../components/DocumentUpload';
import { TextField } from '../../shared/ui/TextField';
import { SelectField } from '../../shared/ui/SelectField';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { DemoNotice } from '../../shared/ui/DemoNotice';
import { useAppToast } from '../../shared/feedback/useAppToast';
import { LoadingState } from '../../../components/common/LoadingState';

const TYPE_OPTIONS = IDENTITY_DOCUMENT_TYPES.map((t) => ({ value: t.value, label: t.label }));

const toDraft = (d) => ({
  documentType: d?.documentType || '',
  documentNumber: d?.documentNumber || '',
});

export function IdentityPage() {
  const profile = useKycStore((s) => s.profile);
  const loading = useKycStore((s) => s.loading);
  const saveIdentityDetails = useKycStore((s) => s.saveIdentityDetails);
  const navigate = useNavigate();
  const toast = useAppToast();

  const { draft, update, errors, clearError, saving, submit } = useSectionDraft({
    profile,
    sectionKey: 'identityDetails',
    toDraft,
    saveAction: saveIdentityDetails,
  });

  if (loading && !profile) {
    return (
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px]">
        <LoadingState label="Loading identity details…" rows={3} />
      </div>
    );
  }

  const selectedType = IDENTITY_DOCUMENT_TYPES.find((t) => t.value === draft.documentType) || null;
  const existingDoc = (profile?.documents || []).find((d) => d.category === KYC_DOCUMENT_CATEGORIES.IDENTITY) || null;
  const typeMismatch = Boolean(selectedType && existingDoc && existingDoc.documentType !== selectedType.value);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    const res = await submit();
    if (!res.ok) {
      const firstKey = Object.keys(res.errors || {})[0];
      if (firstKey === 'documentType' || firstKey === 'documentNumber') {
        document.getElementById(firstKey === 'documentType' ? 'id-documentType' : 'id-documentNumber')?.focus();
      }
      return;
    }
    toast.success('Identity details saved', 'Section complete — continue to address verification.');
    navigate('/kyc/address');
  };

  return (
    <form onSubmit={handleSave} noValidate>
      <KycSectionCard
        stepIndex={2}
        stepCount={4}
        title="Identity verification"
        description="Select a government photo ID and upload a copy. Document numbers receive a format check only — nothing is verified."
        onBack={() => navigate('/kyc/personal-details')}
        onSave={handleSave}
        saving={saving}
      >
        {errors.form && (
          <NoticeBanner tone="warning" role="alert">
            {errors.form}
          </NoticeBanner>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectField
            id="id-documentType"
            label="Document type"
            required
            placeholder="Select document type"
            options={TYPE_OPTIONS}
            value={draft.documentType}
            onChange={(e) => update('documentType', e.target.value)}
            error={errors.documentType || null}
            hint="Requirements are configurable. Aadhaar is not required or collected in this demo."
          />

          <TextField
            id="id-documentNumber"
            label={selectedType?.numberLabel || 'Document number'}
            required={Boolean(selectedType?.numberRequired)}
            mono
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder={selectedType?.numberPlaceholder || 'Select a document type first'}
            disabled={!selectedType}
            hint="Format check only — the number is not validated against any registry."
            value={draft.documentNumber}
            onChange={(e) => update('documentNumber', e.target.value.toUpperCase())}
            error={errors.documentNumber || null}
          />
        </div>

        {typeMismatch && (
          <NoticeBanner tone="warning" role="alert" title="Document type changed">
            The uploaded document is a {existingDoc.documentTypeLabel}. Replace it so it matches the selected{' '}
            {selectedType.label}, or switch the selection back.
          </NoticeBanner>
        )}

        {errors.document && (
          <NoticeBanner tone="danger" role="alert">
            {errors.document}
          </NoticeBanner>
        )}

        <DocumentUpload
          category={KYC_DOCUMENT_CATEGORIES.IDENTITY}
          documentType={draft.documentType}
          documentTypeLabel={selectedType?.label || 'Identity document'}
          required={Boolean(KYC_REQUIREMENTS.identityDetails.documentRequired)}
          disabled={saving}
          onUploaded={() => clearError('document')}
          title="Identity document"
        />

        <DemoNotice title="Synthetic files only">
          Never use a real identity document in this demo. Use the generated synthetic sample; the upload is
          simulated, previewed locally and never transmitted.
        </DemoNotice>
      </KycSectionCard>
    </form>
  );
}
