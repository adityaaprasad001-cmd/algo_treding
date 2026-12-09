import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useKycStore } from '../store/useKycStore';
import { useSectionDraft } from '../hooks/useSectionDraft';
import { BANK_ACCOUNT_TYPES, BANK_PROOF_TYPES, KYC_DOCUMENT_CATEGORIES, KYC_REQUIREMENTS } from '../constants/kycConstants';
import { maskAccountNumber } from '../utils/masking';
import { KycSectionCard } from '../components/KycSectionCard';
import { DocumentUpload } from '../components/DocumentUpload';
import { TextField } from '../../shared/ui/TextField';
import { SelectField } from '../../shared/ui/SelectField';
import { NoticeBanner } from '../../shared/ui/NoticeBanner';
import { DemoNotice } from '../../shared/ui/DemoNotice';
import { useAppToast } from '../../shared/feedback/useAppToast';
import { LoadingState } from '../../../components/common/LoadingState';

const BANK_TYPE_OPTIONS = BANK_ACCOUNT_TYPES.map((t) => ({ value: t.value, label: t.label }));
const PROOF_OPTIONS = BANK_PROOF_TYPES.map((t) => ({ value: t.value, label: t.label }));

export function BankDetailsPage() {
  const profile = useKycStore((s) => s.profile);
  const loading = useKycStore((s) => s.loading);
  const saveBankDetails = useKycStore((s) => s.saveBankDetails);
  const navigate = useNavigate();
  const toast = useAppToast();

  const { draft, update, errors, setErrors, clearError, saving, submit } = useSectionDraft({
    profile,
    sectionKey: 'bankDetails',
    toDraft: (d) => ({
      accountHolderName: d?.accountHolderName || '',
      bankName: d?.bankName || '',
      accountNumber: d?.accountNumber || '',
      confirmAccountNumber: d?.accountNumber || '',
      ifsc: d?.ifsc || '',
      accountType: d?.accountType || '',
      proofType: d?.proofType || 'CANCELLED_CHEQUE',
    }),
    saveAction: saveBankDetails,
  });

  if (loading && !profile) {
    return (
      <div className="bg-[#12161D] border border-[#232833] rounded-[8px]">
        <LoadingState label="Loading bank details…" rows={3} />
      </div>
    );
  }

  const selectedProof = BANK_PROOF_TYPES.find((t) => t.value === draft.proofType) || null;
  const confirmMismatch = Boolean(draft.confirmAccountNumber) && draft.confirmAccountNumber.replace(/\s/g, '') !== draft.accountNumber.replace(/\s/g, '');

  const FIELD_IDS = {
    accountHolderName: 'bank-holder',
    bankName: 'bank-name',
    accountNumber: 'bank-accountNumber',
    confirmAccountNumber: 'bank-confirmAccountNumber',
    ifsc: 'bank-ifsc',
    accountType: 'bank-accountType',
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (confirmMismatch) {
      setErrors({ confirmAccountNumber: 'Account numbers do not match.' });
      document.getElementById(FIELD_IDS.confirmAccountNumber)?.focus();
      return;
    }
    const res = await submit();
    if (!res.ok) {
      const firstKey = Object.keys(res.errors || {})[0];
      if (firstKey && FIELD_IDS[firstKey]) document.getElementById(FIELD_IDS[firstKey])?.focus();
      return;
    }
    toast.success('Bank details saved', 'Section complete — review and submit when ready.');
    navigate('/kyc/review');
  };

  return (
    <form onSubmit={handleSave} noValidate>
      <KycSectionCard
        stepIndex={4}
        stepCount={4}
        title="Bank account details"
        description="Payout account and proof. Account numbers are masked everywhere except this form and are never persisted to browser storage."
        onBack={() => navigate('/kyc/address')}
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
            id={FIELD_IDS.accountHolderName}
            label="Account holder name"
            required
            autoComplete="off"
            value={draft.accountHolderName}
            onChange={(e) => update('accountHolderName', e.target.value)}
            error={errors.accountHolderName || null}
          />
          <TextField
            id={FIELD_IDS.bankName}
            label="Bank name"
            required
            autoComplete="off"
            value={draft.bankName}
            onChange={(e) => update('bankName', e.target.value)}
            error={errors.bankName || null}
          />
          <TextField
            id={FIELD_IDS.accountNumber}
            label="Account number"
            required
            mono
            inputMode="numeric"
            autoComplete="off"
            placeholder="6–18 digits"
            hint={draft.accountNumber ? `Displayed elsewhere as ${maskAccountNumber(draft.accountNumber)}` : 'Stored in memory only; masked in review and summaries.'}
            value={draft.accountNumber}
            onChange={(e) => update('accountNumber', e.target.value.replace(/[^\d\s]/g, ''))}
            error={errors.accountNumber || null}
          />
          <TextField
            id={FIELD_IDS.confirmAccountNumber}
            label="Confirm account number"
            required
            mono
            inputMode="numeric"
            autoComplete="off"
            placeholder="Re-enter the account number"
            value={draft.confirmAccountNumber}
            onChange={(e) => update('confirmAccountNumber', e.target.value.replace(/[^\d\s]/g, ''))}
            error={errors.confirmAccountNumber || null}
          />
          <TextField
            id={FIELD_IDS.ifsc}
            label="IFSC code"
            required
            mono
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. HDFC0001234"
            value={draft.ifsc}
            onChange={(e) => update('ifsc', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11))}
            error={errors.ifsc || null}
          />
          <SelectField
            id={FIELD_IDS.accountType}
            label="Account type"
            required
            placeholder="Select account type"
            options={BANK_TYPE_OPTIONS}
            value={draft.accountType}
            onChange={(e) => update('accountType', e.target.value)}
            error={errors.accountType || null}
          />
          <SelectField
            id="bank-proofType"
            className="sm:col-span-2"
            label="Bank proof document type"
            required
            options={PROOF_OPTIONS}
            value={draft.proofType}
            onChange={(e) => update('proofType', e.target.value)}
            error={null}
          />
        </div>

        {errors.document && (
          <NoticeBanner tone="danger" role="alert">
            {errors.document}
          </NoticeBanner>
        )}

        <DocumentUpload
          category={KYC_DOCUMENT_CATEGORIES.BANK}
          documentType={draft.proofType}
          documentTypeLabel={selectedProof?.label || 'Bank proof'}
          required={Boolean(KYC_REQUIREMENTS.bankDetails.documentRequired)}
          disabled={saving}
          onUploaded={() => clearError('document')}
          title="Bank proof document"
        />

        <DemoNotice title="No bank verification">
          The account number, IFSC and proof document are checked for format only. No penny drop, penny test or
          bank verification takes place in this frontend demo.
        </DemoNotice>
      </KycSectionCard>
    </form>
  );
}
