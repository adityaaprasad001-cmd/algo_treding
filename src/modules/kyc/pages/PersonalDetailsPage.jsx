import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useKycStore } from '../store/useKycStore';
import { useSectionDraft } from '../hooks/useSectionDraft';
import { COUNTRIES } from '../constants/kycConstants';
import { countryMeta } from '../utils/kycValidation';
import { KycSectionCard } from '../components/KycSectionCard';
import { TextField } from '../../shared/ui/TextField';
import { SelectField } from '../../shared/ui/SelectField';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { useAppToast } from '../../shared/feedback/useAppToast';
import { LoadingState } from '../../../components/common/LoadingState';

const COUNTRY_OPTIONS = COUNTRIES.map((c) => ({ value: c.value, label: c.label }));
const FIELD_IDS = {
  fullName: 'pd-fullName',
  dateOfBirth: 'pd-dateOfBirth',
  email: 'pd-email',
  mobile: 'pd-mobile',
  countryOfResidence: 'pd-countryOfResidence',
  nationality: 'pd-nationality',
  residentialAddress: 'pd-residentialAddress',
};

const toDraft = (d) => ({
  fullName: d?.fullName || '',
  dateOfBirth: d?.dateOfBirth || '',
  email: d?.email || '',
  mobile: d?.mobile || '',
  countryOfResidence: d?.countryOfResidence || 'IN',
  nationality: d?.nationality || 'IN',
  residentialAddress: d?.residentialAddress || '',
});

export function PersonalDetailsPage() {
  const profile = useKycStore((s) => s.profile);
  const loading = useKycStore((s) => s.loading);
  const savePersonalDetails = useKycStore((s) => s.savePersonalDetails);
  const navigate = useNavigate();
  const toast = useAppToast();

  const { draft, update, errors, saving, submit } = useSectionDraft({
    profile,
    sectionKey: 'personalDetails',
    toDraft,
    saveAction: savePersonalDetails,
  });

  if (loading && !profile) {
    return (
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px]">
        <LoadingState label="Loading personal details…" rows={4} />
      </div>
    );
  }

  const residence = countryMeta(draft.countryOfResidence);
  const todayIso = new Date().toISOString().slice(0, 10);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    const res = await submit();
    if (!res.ok) {
      const firstKey = Object.keys(res.errors || {})[0];
      if (firstKey && FIELD_IDS[firstKey]) document.getElementById(FIELD_IDS[firstKey])?.focus();
      return;
    }
    toast.success('Personal details saved', 'Section complete — continue to identity verification.');
    navigate('/kyc/identity');
  };

  return (
    <form onSubmit={handleSave} noValidate>
      <KycSectionCard
        stepIndex={1}
        stepCount={4}
        title="Personal details"
        description="Legal identity and contact details exactly as they appear on your documents. Synthetic data only in this demo."
        onBack={() => navigate('/kyc')}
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
            id={FIELD_IDS.fullName}
            className="sm:col-span-2"
            label="Full legal name"
            required
            autoComplete="name"
            placeholder="e.g. Aarav Sharma (synthetic)"
            value={draft.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            error={errors.fullName || null}
          />

          <TextField
            id={FIELD_IDS.dateOfBirth}
            type="date"
            label="Date of birth"
            required
            max={todayIso}
            autoComplete="bday"
            value={draft.dateOfBirth}
            onChange={(e) => update('dateOfBirth', e.target.value)}
            error={errors.dateOfBirth || null}
          />

          <TextField
            id={FIELD_IDS.email}
            type="email"
            label="Email address"
            required
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.email}
            onChange={(e) => update('email', e.target.value)}
            error={errors.email || null}
          />

          <SelectField
            id={FIELD_IDS.countryOfResidence}
            label="Country of residence"
            required
            options={COUNTRY_OPTIONS}
            value={draft.countryOfResidence}
            onChange={(e) => update('countryOfResidence', e.target.value)}
            error={errors.countryOfResidence || null}
          />

          <SelectField
            id={FIELD_IDS.nationality}
            label="Nationality"
            required
            options={COUNTRY_OPTIONS}
            value={draft.nationality}
            onChange={(e) => update('nationality', e.target.value)}
            error={errors.nationality || null}
          />

          <TextField
            id={FIELD_IDS.mobile}
            type="tel"
            label="Mobile number"
            required
            mono
            inputMode="tel"
            autoComplete="tel"
            placeholder={residence.dialCode ? `${residence.dialCode} 98765 43210` : 'National mobile number'}
            hint={`Validated against the ${residence.label} numbering format${residence.dialCode ? ` (${residence.dialCode})` : ''}.`}
            value={draft.mobile}
            onChange={(e) => update('mobile', e.target.value)}
            error={errors.mobile || null}
          />

          <TextField
            id={FIELD_IDS.residentialAddress}
            type="textarea"
            className="sm:col-span-2"
            label="Residential address"
            required
            rows={3}
            autoComplete="street-address"
            placeholder="Flat / house no., street, area, landmark"
            value={draft.residentialAddress}
            onChange={(e) => update('residentialAddress', e.target.value)}
            error={errors.residentialAddress || null}
          />
        </div>
      </KycSectionCard>
    </form>
  );
}
