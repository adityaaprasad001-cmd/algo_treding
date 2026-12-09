/**
 * MOCK KYC SERVICE — frontend demonstration only (AUTH-001 §7/§8).
 *
 * Holds the KYC profile in module memory (never persisted, never transmitted) and simulates
 * latency. Document uploads keep metadata only — file bytes are never stored. Every method
 * resolves to `{ ok: true, ...payload }` or `{ ok: false, code, message, errors? }`.
 *
 * The UI and the KYC store import ONLY `kycService.js`, which currently re-exports this
 * implementation. The future backend replaces this file while preserving the contract.
 */
import {
  ADDRESS_PROOF_TYPES,
  BANK_PROOF_TYPES,
  IDENTITY_DOCUMENT_TYPES,
  KYC_DOCUMENT_CATEGORIES,
  KYC_EDITABLE_STATUSES,
  KYC_REQUIREMENTS,
  KYC_STATUS,
  KYC_TIMELINE_EVENT_META,
} from '../constants/kycConstants';
import {
  validateAddressDetails,
  validateBankDetails,
  validateFile,
  validateIdentityDetails,
  validatePersonalDetails,
} from '../utils/kycValidation';
import { canSubmit, computeCompletionPercent } from '../utils/kycProgress';

const config = { latencyMs: 350 };
export function configureMockKyc(overrides = {}) {
  Object.assign(config, overrides);
}

const wait = (ms = config.latencyMs) => new Promise((resolve) => setTimeout(resolve, ms));
const nowIso = () => new Date().toISOString();

let seq = 7300;
const nextId = (prefix) => `${prefix}-${++seq}`;

const DEMO_ACCOUNT_CREATED_AT = '2026-11-02T09:15:00.000Z';

let profile = createInitialProfile();

function createInitialProfile() {
  return {
    id: 'KYC-DEMO-0001',
    status: KYC_STATUS.NOT_STARTED,
    personalDetails: {
      fullName: '',
      dateOfBirth: '',
      email: '',
      mobile: '',
      countryOfResidence: 'IN',
      nationality: 'IN',
      residentialAddress: '',
    },
    identityDetails: null,
    addressDetails: null,
    bankDetails: null,
    documents: [],
    declarations: { accepted: false, termsAccepted: false, acceptedAt: null },
    submission: null,
    review: null,
    resubmissionCount: 0,
    timeline: [
      {
        id: 'KYCT-0001',
        at: DEMO_ACCOUNT_CREATED_AT,
        type: 'ACCOUNT_CREATED',
        label: KYC_TIMELINE_EVENT_META.ACCOUNT_CREATED.label,
        detail: 'Owner account provisioned by operator',
        tone: 'neutral',
      },
    ],
    updatedAt: nowIso(),
  };
}

function documentTypeLabel(type) {
  return (
    IDENTITY_DOCUMENT_TYPES.find((t) => t.value === type)?.label ||
    ADDRESS_PROOF_TYPES.find((t) => t.value === type)?.label ||
    BANK_PROOF_TYPES.find((t) => t.value === type)?.label ||
    type
  );
}

function inferCategory(documentType) {
  if (IDENTITY_DOCUMENT_TYPES.some((t) => t.value === documentType)) return KYC_DOCUMENT_CATEGORIES.IDENTITY;
  if (ADDRESS_PROOF_TYPES.some((t) => t.value === documentType)) return KYC_DOCUMENT_CATEGORIES.ADDRESS;
  if (BANK_PROOF_TYPES.some((t) => t.value === documentType)) return KYC_DOCUMENT_CATEGORIES.BANK;
  return null;
}

function pushTimeline(type, detail) {
  const meta = KYC_TIMELINE_EVENT_META[type] || { label: type, tone: 'neutral' };
  profile.timeline = [{ id: nextId('KYCT'), at: nowIso(), type, label: meta.label, detail, tone: meta.tone }, ...profile.timeline];
}

function markInProgress() {
  if (profile.status === KYC_STATUS.NOT_STARTED) profile.status = KYC_STATUS.IN_PROGRESS;
}

function editableError() {
  return {
    ok: false,
    code: 'LOCKED',
    message: 'Sections are locked while the application is submitted or under review.',
  };
}

function makeReference() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KYC-${ymd}-${rand}`;
}

function sectionDocument(category, documentType) {
  const docs = profile.documents;
  return docs.find((d) => d.category === category && (documentType ? d.documentType === documentType : true)) || null;
}

/** The document/proof type currently selected for a category (null when the section is still empty). */
function selectedTypeForCategory(category) {
  if (category === KYC_DOCUMENT_CATEGORIES.IDENTITY) return profile.identityDetails?.documentType || null;
  if (category === KYC_DOCUMENT_CATEGORIES.ADDRESS) return profile.addressDetails?.proofType || null;
  if (category === KYC_DOCUMENT_CATEGORIES.BANK) return profile.bankDetails?.proofType || null;
  return null;
}

function validateSectionDocument(sectionId, category, documentType, errors) {
  if (!KYC_REQUIREMENTS[sectionId]?.documentRequired) return;
  const existing = profile.documents.find((d) => d.category === category);
  if (!existing) {
    errors.document = 'Upload the required document before continuing.';
    return;
  }
  if (documentType && existing.documentType !== documentType) {
    errors.document = `Uploaded document (${documentTypeLabel(existing.documentType)}) does not match the selected type. Replace the document.`;
  }
}

export const mockKycService = {
  async getKycProfile({ defaultEmail } = {}) {
    await wait();
    if (defaultEmail && !profile.personalDetails.email) {
      profile = { ...profile, personalDetails: { ...profile.personalDetails, email: String(defaultEmail).trim().toLowerCase() } };
    }
    return { ok: true, profile };
  },

  async getKycStatus() {
    await wait(Math.min(config.latencyMs, 200));
    return { ok: true, status: profile.status, submission: profile.submission, review: profile.review, completionPercent: computeCompletionPercent(profile) };
  },

  async getKycTimeline() {
    await wait(Math.min(config.latencyMs, 200));
    return { ok: true, timeline: profile.timeline };
  },

  async savePersonalDetails(data) {
    await wait();
    if (!KYC_EDITABLE_STATUSES.includes(profile.status)) return editableError();
    const errors = validatePersonalDetails(data);
    if (Object.keys(errors).length > 0) return { ok: false, code: 'VALIDATION', errors };
    profile = {
      ...profile,
      personalDetails: {
        fullName: String(data.fullName).trim(),
        dateOfBirth: data.dateOfBirth,
        email: String(data.email).trim().toLowerCase(),
        mobile: String(data.mobile).trim(),
        countryOfResidence: data.countryOfResidence,
        nationality: data.nationality,
        residentialAddress: String(data.residentialAddress).trim(),
        savedAt: nowIso(),
      },
      updatedAt: nowIso(),
    };
    markInProgress();
    pushTimeline('SECTION_SAVED', 'Personal details saved');
    return { ok: true, profile };
  },

  async saveIdentityDetails(data) {
    await wait();
    if (!KYC_EDITABLE_STATUSES.includes(profile.status)) return editableError();
    const errors = validateIdentityDetails(data);
    if (Object.keys(errors).length === 0) {
      validateSectionDocument('identityDetails', KYC_DOCUMENT_CATEGORIES.IDENTITY, data.documentType, errors);
    }
    if (Object.keys(errors).length > 0) return { ok: false, code: 'VALIDATION', errors };
    profile = {
      ...profile,
      identityDetails: {
        documentType: data.documentType,
        documentNumber: String(data.documentNumber || '').trim().toUpperCase(),
        documentId: sectionDocument(KYC_DOCUMENT_CATEGORIES.IDENTITY, data.documentType)?.id || null,
        savedAt: nowIso(),
      },
      updatedAt: nowIso(),
    };
    markInProgress();
    pushTimeline('SECTION_SAVED', `Identity details saved (${documentTypeLabel(data.documentType)})`);
    return { ok: true, profile };
  },

  async saveAddressDetails(data) {
    await wait();
    if (!KYC_EDITABLE_STATUSES.includes(profile.status)) return editableError();
    const errors = validateAddressDetails(data);
    if (Object.keys(errors).length === 0) {
      validateSectionDocument('addressDetails', KYC_DOCUMENT_CATEGORIES.ADDRESS, data.proofType, errors);
    }
    if (Object.keys(errors).length > 0) return { ok: false, code: 'VALIDATION', errors };
    profile = {
      ...profile,
      addressDetails: {
        line1: String(data.line1).trim(),
        line2: String(data.line2 || '').trim(),
        city: String(data.city).trim(),
        state: String(data.state).trim(),
        postalCode: String(data.postalCode).trim(),
        country: data.country,
        proofType: data.proofType,
        proofDocumentId: sectionDocument(KYC_DOCUMENT_CATEGORIES.ADDRESS, data.proofType)?.id || null,
        savedAt: nowIso(),
      },
      updatedAt: nowIso(),
    };
    markInProgress();
    pushTimeline('SECTION_SAVED', 'Address details saved');
    return { ok: true, profile };
  },

  async saveBankDetails(data) {
    await wait();
    if (!KYC_EDITABLE_STATUSES.includes(profile.status)) return editableError();
    const errors = validateBankDetails(data);
    if (Object.keys(errors).length === 0) {
      validateSectionDocument('bankDetails', KYC_DOCUMENT_CATEGORIES.BANK, null, errors);
    }
    if (Object.keys(errors).length > 0) return { ok: false, code: 'VALIDATION', errors };
    profile = {
      ...profile,
      bankDetails: {
        accountHolderName: String(data.accountHolderName).trim(),
        bankName: String(data.bankName).trim(),
        accountNumber: String(data.accountNumber).replace(/\s+/g, ''),
        ifsc: String(data.ifsc).trim().toUpperCase(),
        accountType: data.accountType,
        proofDocumentId: sectionDocument(KYC_DOCUMENT_CATEGORIES.BANK)?.id || null,
        savedAt: nowIso(),
      },
      updatedAt: nowIso(),
    };
    markInProgress();
    pushTimeline('SECTION_SAVED', `Bank details saved (${documentTypeLabel(data.accountType)})`);
    return { ok: true, profile };
  },

  /**
   * Simulated upload: validates type/size, reports progress, stores METADATA ONLY.
   * The file content is never read into the profile or persisted anywhere.
   */
  async uploadDocument(file, documentType, { category, onProgress } = {}) {
    const resolvedCategory = category || inferCategory(documentType);
    if (!resolvedCategory) {
      return { ok: false, code: 'UNKNOWN_TYPE', message: 'Select a document type before uploading.' };
    }
    const fileCheck = validateFile(file);
    if (!fileCheck.ok) return fileCheck;
    // The uploaded document must agree with the document/proof type selected for that section.
    const selectedType = selectedTypeForCategory(resolvedCategory);
    if (selectedType && selectedType !== documentType) {
      return { ok: false, code: 'TYPE_MISMATCH', message: `This section expects a ${documentTypeLabel(selectedType)}. Replace the document or change the selected type first.` };
    }

    const progressSteps = [12, 38, 71, 100];
    for (const step of progressSteps) {
      if (typeof onProgress === 'function') onProgress(step);
      // eslint-disable-next-line no-await-in-loop
      await wait(180);
    }

    // One document per category — a new upload replaces the previous one.
    const previous = profile.documents.filter((d) => d.category === resolvedCategory);
    const newDocumentId = nextId('DOC');
    const relink = (section) => {
      if (!section) return section;
      const linkKeys = ['documentId', 'proofDocumentId'];
      if (!previous.some((d) => linkKeys.some((k) => section[k] === d.id))) return section;
      const next = { ...section };
      for (const k of linkKeys) if (previous.some((d) => next[k] === d.id)) next[k] = newDocumentId;
      return next;
    };
    profile = {
      ...profile,
      identityDetails: relink(profile.identityDetails),
      addressDetails: relink(profile.addressDetails),
      bankDetails: relink(profile.bankDetails),
      documents: [
        ...profile.documents.filter((d) => d.category !== resolvedCategory),
        {
          id: newDocumentId,
          category: resolvedCategory,
          documentType,
          documentTypeLabel: documentTypeLabel(documentType),
          fileName: file.name,
          fileSize: Number(file.size) || 0,
          mimeType: file.type || 'application/octet-stream',
          previewKind: String(file.type).startsWith('image/') ? 'image' : 'pdf',
          uploadedAt: nowIso(),
          status: 'UPLOADED_SIMULATED',
          synthetic: /^SYNTHETIC/i.test(String(file.name)),
        },
      ],
      updatedAt: nowIso(),
    };
    if (previous.length > 0) {
      pushTimeline('DOCUMENT_REMOVED', `Replaced previous ${previous[0].documentTypeLabel} file`);
    }
    pushTimeline('DOCUMENT_UPLOADED', `${documentTypeLabel(documentType)} · ${file.name}`);
    markInProgress();
    return { ok: true, document: profile.documents.find((d) => d.category === resolvedCategory), profile };
  },

  async removeDocument(documentId) {
    await wait(Math.min(config.latencyMs, 250));
    const target = profile.documents.find((d) => d.id === documentId);
    if (!target) return { ok: false, code: 'NOT_FOUND', message: 'Document not found.' };
    // Drop the document and clear any section link that pointed at it, so completeness is recomputed correctly.
    const unlink = (section) => {
      if (!section) return section;
      const linkKeys = ['documentId', 'proofDocumentId'];
      if (!linkKeys.some((k) => section[k] === documentId)) return section;
      const next = { ...section };
      for (const k of linkKeys) if (next[k] === documentId) next[k] = null;
      return next;
    };
    profile = {
      ...profile,
      documents: profile.documents.filter((d) => d.id !== documentId),
      identityDetails: unlink(profile.identityDetails),
      addressDetails: unlink(profile.addressDetails),
      bankDetails: unlink(profile.bankDetails),
      updatedAt: nowIso(),
    };
    pushTimeline('DOCUMENT_REMOVED', `${target.documentTypeLabel} · ${target.fileName}`);
    return { ok: true, profile };
  },

  async submitKyc({ declarations } = {}) {
    await wait(Math.max(config.latencyMs, 500));
    if (!KYC_EDITABLE_STATUSES.includes(profile.status)) return editableError();

    const gate = canSubmit(profile);
    const declarationsAccepted = Boolean(declarations?.accepted && declarations?.termsAccepted);
    if (gate.incompleteSections.length > 0 || !declarationsAccepted) {
      return {
        ok: false,
        code: 'INCOMPLETE',
        message: 'Complete all mandatory sections and accept the declarations before submitting.',
        incompleteSections: gate.incompleteSections,
        declarationsOk: declarationsAccepted,
      };
    }

    const isResubmission = profile.resubmissionCount > 0 || profile.status === KYC_STATUS.ACTION_REQUIRED || profile.status === KYC_STATUS.REJECTED;
    const reference = makeReference();
    profile = {
      ...profile,
      declarations: { accepted: true, termsAccepted: true, acceptedAt: nowIso() },
      status: KYC_STATUS.UNDER_REVIEW,
      review: null,
      resubmissionCount: isResubmission ? profile.resubmissionCount + 1 : profile.resubmissionCount,
      submission: {
        reference,
        submittedAt: nowIso(),
        // v1 on first submission; each resubmission increments the previous version.
        version: (profile.submission?.version || 0) + 1,
      },
      updatedAt: nowIso(),
    };
    pushTimeline(isResubmission ? 'RESUBMITTED' : 'SUBMITTED', `Reference ${reference}${isResubmission ? ` · resubmission #${profile.resubmissionCount}` : ''}`);
    return { ok: true, profile, reference };
  },

  /**
   * Demo-only reviewer simulation so every status screen can be exercised in the frontend.
   * Not part of the production contract — the real backend drives these transitions.
   */
  async applyMockReviewOutcome(outcome, payload = {}) {
    await wait(Math.max(config.latencyMs, 400));
    const allowed = [KYC_STATUS.SUBMITTED, KYC_STATUS.UNDER_REVIEW, KYC_STATUS.ACTION_REQUIRED, KYC_STATUS.REJECTED, KYC_STATUS.APPROVED];
    if (!allowed.includes(profile.status)) {
      return { ok: false, code: 'INVALID_TRANSITION', message: 'Submit the application before simulating a review outcome.' };
    }
    const decidedAt = nowIso();
    switch (outcome) {
      case KYC_STATUS.SUBMITTED:
        profile = { ...profile, status: KYC_STATUS.SUBMITTED, review: null, updatedAt: decidedAt };
        pushTimeline('SUBMITTED', 'Marked as queued for review (demo)');
        break;
      case KYC_STATUS.UNDER_REVIEW:
        profile = { ...profile, status: KYC_STATUS.UNDER_REVIEW, review: null, updatedAt: decidedAt };
        pushTimeline('REVIEW_STARTED', 'Reviewer opened the application (demo)');
        break;
      case KYC_STATUS.APPROVED:
        profile = {
          ...profile,
          status: KYC_STATUS.APPROVED,
          review: { decision: KYC_STATUS.APPROVED, decidedAt, reason: null, affectedSection: null, message: 'All sections accepted (simulated).' },
          updatedAt: decidedAt,
        };
        pushTimeline('APPROVED', 'Simulated approval recorded');
        break;
      case KYC_STATUS.ACTION_REQUIRED: {
        const section = payload.affectedSection || 'bankDetails';
        const reason = payload.reason || 'Bank proof image is unclear — the account number is not legible. Re-upload a clearer copy.';
        profile = {
          ...profile,
          status: KYC_STATUS.ACTION_REQUIRED,
          review: { decision: KYC_STATUS.ACTION_REQUIRED, decidedAt, reason, affectedSection: section, message: payload.message || 'A reviewer requested a correction before the application can proceed.' },
          updatedAt: decidedAt,
        };
        pushTimeline('ACTION_REQUIRED', reason);
        break;
      }
      case KYC_STATUS.REJECTED: {
        const reason = payload.reason || 'Synthetic rejection reason: identity document could not be matched to the declared name format (demo reason only — no verification took place).';
        profile = {
          ...profile,
          status: KYC_STATUS.REJECTED,
          review: { decision: KYC_STATUS.REJECTED, decidedAt, reason, affectedSection: payload.affectedSection || 'identityDetails', message: payload.message || 'The application was rejected (simulated).', resubmissionAllowed: true },
          updatedAt: decidedAt,
        };
        pushTimeline('REJECTED', reason);
        break;
      }
      default:
        return { ok: false, code: 'UNKNOWN_OUTCOME', message: `Unknown review outcome "${outcome}".` };
    }
    return { ok: true, profile };
  },

  async resetMockKyc({ defaultEmail } = {}) {
    await wait(Math.min(config.latencyMs, 250));
    profile = createInitialProfile();
    if (defaultEmail) profile = { ...profile, personalDetails: { ...profile.personalDetails, email: defaultEmail } };
    pushTimeline('RESET', 'KYC demo data reset to initial state');
    return { ok: true, profile };
  },
};
