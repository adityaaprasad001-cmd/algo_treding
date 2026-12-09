import { KYC_REVIEW_STEP, KYC_STEPS, KYC_STATUS, KYC_DOCUMENT_CATEGORIES } from '../constants/kycConstants';
import {
  validateAddressDetails,
  validateBankDetails,
  validateIdentityDetails,
  validatePersonalDetails,
  requirementFor,
} from './kycValidation';

function fieldErrors(data, validator) {
  const errors = validator(data);
  return Object.values(errors).filter(Boolean);
}

function hasDocument(profile, category, documentType) {
  const docs = Array.isArray(profile?.documents) ? profile.documents : [];
  return docs.find((d) => d.category === category && (documentType ? d.documentType === documentType : true)) || null;
}

function documentMismatch(profile, category, documentType) {
  if (!documentType) return false;
  const docs = Array.isArray(profile?.documents) ? profile.documents : [];
  const existing = docs.find((d) => d.category === category);
  return Boolean(existing && existing.documentType !== documentType);
}

/**
 * Section completeness — single source of truth for stepper, overview, review and submission.
 * Returns one entry per KYC section with `complete`, `missing` (human-readable) and `actionRequired`.
 */
export function computeStepCompletion(profile) {
  return KYC_STEPS.map((step) => {
    const data = profile?.[step.id];
    const requirements = requirementFor(step.id);
    const missing = [];
    let complete = false;

    if (step.id === 'personalDetails') {
      missing.push(...fieldErrors(data, validatePersonalDetails));
      complete = Boolean(data) && missing.length === 0;
    } else if (step.id === 'identityDetails') {
      missing.push(...fieldErrors(data, validateIdentityDetails));
      if (requirements.documentRequired) {
        const doc = hasDocument(profile, KYC_DOCUMENT_CATEGORIES.IDENTITY, data?.documentType);
        if (!doc) missing.push('Identity document not uploaded.');
        else if (documentMismatch(profile, KYC_DOCUMENT_CATEGORIES.IDENTITY, data?.documentType)) {
          missing.push('Uploaded document type does not match the selection.');
        }
      }
      complete = Boolean(data) && missing.length === 0;
    } else if (step.id === 'addressDetails') {
      missing.push(...fieldErrors(data, validateAddressDetails));
      if (requirements.documentRequired) {
        const doc = hasDocument(profile, KYC_DOCUMENT_CATEGORIES.ADDRESS, data?.proofType);
        if (!doc) missing.push('Address proof document not uploaded.');
        else if (documentMismatch(profile, KYC_DOCUMENT_CATEGORIES.ADDRESS, data?.proofType)) {
          missing.push('Uploaded address proof type does not match the selection.');
        }
      }
      complete = Boolean(data) && missing.length === 0;
    } else if (step.id === 'bankDetails') {
      missing.push(...fieldErrors(data, validateBankDetails));
      if (requirements.documentRequired && !hasDocument(profile, KYC_DOCUMENT_CATEGORIES.BANK)) {
        missing.push('Bank proof document not uploaded.');
      }
      complete = Boolean(data) && missing.length === 0;
    }

    return {
      ...step,
      complete,
      missing,
      actionRequired: profile?.review?.affectedSection === step.id && profile?.status === KYC_STATUS.ACTION_REQUIRED,
    };
  });
}

export function computeCompletionPercent(profile) {
  const steps = computeStepCompletion(profile);
  const earned = steps.filter((s) => s.complete).reduce((sum, s) => sum + s.weight, 0);
  return Math.round(earned);
}

/** Next required action for the overview / status screens. */
export function getNextAction(profile) {
  const status = profile?.status;
  if (status === KYC_STATUS.SUBMITTED || status === KYC_STATUS.UNDER_REVIEW || status === KYC_STATUS.APPROVED) {
    return { type: 'status', label: 'View status', path: '/kyc/status' };
  }
  if (status === KYC_STATUS.ACTION_REQUIRED) {
    const step = KYC_STEPS.find((s) => s.id === profile?.review?.affectedSection) || KYC_STEPS[0];
    return { type: 'step', label: `Correct ${step.label.toLowerCase()}`, path: step.path };
  }
  if (status === KYC_STATUS.REJECTED) {
    return { type: 'review', label: 'Review details & resubmit', path: KYC_REVIEW_STEP.path };
  }
  const incomplete = computeStepCompletion(profile).find((s) => !s.complete);
  if (incomplete) return { type: 'step', label: `Continue: ${incomplete.label}`, path: incomplete.path };
  return { type: 'review', label: KYC_REVIEW_STEP.label, path: KYC_REVIEW_STEP.path };
}

/** Submission gate: all sections complete + declarations accepted. */
export function canSubmit(profile) {
  const steps = computeStepCompletion(profile);
  const incompleteSections = steps.filter((s) => !s.complete).map((s) => s.id);
  const declarationsOk = Boolean(profile?.declarations?.accepted && profile?.declarations?.termsAccepted);
  return {
    ok: incompleteSections.length === 0 && declarationsOk,
    incompleteSections,
    declarationsOk,
  };
}
