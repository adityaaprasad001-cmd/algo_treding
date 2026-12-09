import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useKycStore } from '../store/useKycStore';
import { useSectionDraft } from '../hooks/useSectionDraft';
import { ADDRESS_PROOF_TYPES, COUNTRIES, KYC_DOCUMENT_CATEGORIES, KYC_REQUIREMENTS } from '../constants/kycConstants';
import { countryMeta } from '../utils/kycValidation';
import { KycSectionCard } from '../components/KycSectionCard';
import { DocumentUpload } from '../components/DocumentUpload';
import { TextField } from '../../shared/ui/TextField';
import { SelectField } from '../../shared/ui/SelectField';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { useAppToast } from '../../shared/feedback/useAppToast';
import { LoadingState } from '../../../components/common/LoadingState';

const PROOF_OPTIONS = ADDRESS_PROOF_TYPES.map((t) => ({ value: t.value, label: t.label }));
const COUNTRY_OPTIONS = COUNTRIES.map((c) => ({ value: c.value, label: c.label }));

export function AddressPage() {
  const profile = useKycStore((s) => s.profile);
  const loading = useKycStore((s) => s.loading);
  const saveAddressDetails = useKycStore((s) => s.saveAddressDetails);
  const navigate = useNavigate();
  const toast = useAppToast();

  const defaultCountry = profile?.personalDetails?.countryOfResidence || 'IN';

  const { draft, update, errors, clearError, saving, submit } = useSectionDraft({
    profile,
    sectionKey: 'addressDetails',
    toDraft: (d) => ({
      line1: d?.line1 || '',
      line2: d?.line2 || '',
      city: d?.city || '',
      state: d?.state || '',
      postalCode: d?.postalCode || '',
      country: d?.country || defaultCountry,
      proofType: d?.proofType || '',
    }),
    saveAction: saveAddressDetails,
  });

  if (loading && !profile) {
    return (
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px]">
        <LoadingState label="Loading address details…" rows={3} />
      </div>
    );
  }

  const country = countryMeta(draft.country);
  const selectedProof = ADDRESS_PROOF_TYPES.find((t) => t.value === draft.proofType) || null;
  const existingDoc = (profile?.documents || []).find((d) => d.category === KYC_DOCUMENT_CATEGORIES.ADDRESS) || null;
  const typeMismatch = Boolean(selectedProof && existingDoc && existingDoc.documentType !== selectedProof.value);

  const FIELD_IDS = {
    line1: 'addr-line1',
    line2: 'addr-line2',
    city: 'addr-city',
    state: 'addr-state',
    postalCode: 'addr-postalCode',
    country: 'addr-country',
    proofType: 'addr-proofType',
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    const res = await submit();
    if (!res.ok) {
      const firstKey = Object.keys(res.errors || {})[0];
      if (firstKey && FIELD_IDS[firstKey]) document.getElementById(FIELD_IDS[firstKey])?.focus();
      return;
    }
    toast.success('Address details saved', 'Section complete — continue to bank account details.');
    navigate('/kyc/bank-details');
  };

  return (
    <form onSubmit={handleSave} noValidate>
      <KycSectionCard
        stepIndex={3}
        stepCount={4}
        title="Address verification"
        description="Residential address and a supporting proof document. Address-proof requirements are configurable."
        onBack={() => navigate('/kyc/identity')}
        onSave={handleSave}
        saving={saving}
      >
        {errors.form && (
          <NoticeBanner tone="warning" role="alert">
            {errors.form}
          </NoticeBanner>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextField
            id={FIELD_IDS.line1}
            className="sm:col-span-2"
            label="Address line 1"
            required
            autoComplete="address-line1"
            value={draft.line1}
            onChange={(e) => update('line1', e.target.value)}
            error={errors.line1 || null}
          />
          <TextField
            id={FIELD_IDS.line2}
            className="sm:col-span-2"
            label="Address line 2 (optional)"
            autoComplete="address-line2"
            value={draft.line2}
            onChange={(e) => update('line2', e.target.value)}
            error={errors.line2 || null}
          />
          <TextField
            id={FIELD_IDS.city}
            label="City"
            required
            autoComplete="address-level2"
            value={draft.city}
            onChange={(e) => update('city', e.target.value)}
            error={errors.city || null}
          />
          <TextField
            id={FIELD_IDS.state}
            label="State / region"
            required
            autoComplete="address-level1"
            value={draft.state}
            onChange={(e) => update('state', e.target.value)}
            error={errors.state || null}
          />
          <TextField
            id={FIELD_IDS.postalCode}
            label={country.postalLabel || 'Postal code'}
            required={Boolean(country.postalPattern)}
            mono
            autoComplete="postal-code"
            value={draft.postalCode}
            onChange={(e) => update('postalCode', e.target.value)}
            error={errors.postalCode || null}
          />
          <SelectField
            id={FIELD_IDS.country}
            label="Country"
            required
            options={COUNTRY_OPTIONS}
            value={draft.country}
            onChange={(e) => update('country', e.target.value)}
            error={errors.country || null}
          />
          <SelectField
            id={FIELD_IDS.proofType}
            className="sm:col-span-2"
            label="Address proof document type"
            required
            placeholder="Select proof type"
            options={PROOF_OPTIONS}
            value={draft.proofType}
            onChange={(e) => update('proofType', e.target.value)}
            error={errors.proofType || null}
          />
        </div>

        {typeMismatch && (
          <NoticeBanner tone="warning" role="alert" title="Proof type changed">
            The uploaded document is a {existingDoc.documentTypeLabel}. Replace it so it matches the selected proof
            type, or switch the selection back.
          </NoticeBanner>
        )}

        {errors.document && (
          <NoticeBanner tone="danger" role="alert">
            {errors.document}
          </NoticeBanner>
        )}

        <DocumentUpload
          category={KYC_DOCUMENT_CATEGORIES.ADDRESS}
          documentType={draft.proofType}
          documentTypeLabel={selectedProof?.label || 'Address proof'}
          required={Boolean(KYC_REQUIREMENTS.addressDetails.documentRequired)}
          disabled={saving}
          onUploaded={() => clearError('document')}
          title="Address proof document"
        />
      </KycSectionCard>
    </form>
  );
}
