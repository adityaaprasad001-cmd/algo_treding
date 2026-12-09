/**
 * KYC SERVICE CONTRACT — the only KYC entry point used by UI and state layers.
 *
 * Replace the implementation below with backend calls (same signatures, same response shapes)
 * when the real KYC provider integration arrives. All methods are async.
 *
 * getKycProfile({ defaultEmail })                 → { ok, profile }
 * getKycStatus()                                  → { ok, status, submission, review, completionPercent }
 * getKycTimeline()                                → { ok, timeline: KycTimelineEvent[] }
 * savePersonalDetails(data)                       → { ok, profile } | { ok:false, code:'VALIDATION', errors } | { ok:false, code:'LOCKED', message }
 * saveIdentityDetails(data)                       → same shape (errors may include `document`)
 * saveAddressDetails(data)                        → same shape (errors may include `document`)
 * saveBankDetails(data)                           → same shape (errors may include `document`)
 * uploadDocument(file, documentType, { category?, onProgress? }) → { ok, document, profile } | { ok:false, code, message }
 * removeDocument(documentId)                      → { ok, profile } | { ok:false, code, message }
 * submitKyc({ declarations })                     → { ok, profile, reference } | { ok:false, code:'INCOMPLETE', incompleteSections, declarationsOk } | LOCKED
 * kycService.demo.applyMockReviewOutcome(outcome, payload) → { ok, profile }   (demo-only reviewer simulation)
 * kycService.demo.resetMockKyc({ defaultEmail })           → { ok, profile }   (demo-only)
 *
 * Profile shape
 * -------------
 * { id, status, personalDetails, identityDetails, addressDetails, bankDetails, documents[],
 *   declarations, submission|null, review|null, resubmissionCount, timeline[], updatedAt }
 *
 * Sensitive values (account number, document number, mobile) exist only in this in-memory
 * profile; nothing is persisted to browser storage and document bytes are never retained.
 */
import { mockKycService } from './mockKycService';

const impl = mockKycService;

/**
 * Explicit facade: exactly the ten mandated methods. UI/state import `kycService` only, so a
 * backend implementation with the same signatures replaces `impl` without touching any page.
 */
export const kycService = Object.freeze({
  getKycProfile: (args) => impl.getKycProfile(args),
  savePersonalDetails: (data) => impl.savePersonalDetails(data),
  saveIdentityDetails: (data) => impl.saveIdentityDetails(data),
  saveAddressDetails: (data) => impl.saveAddressDetails(data),
  saveBankDetails: (data) => impl.saveBankDetails(data),
  uploadDocument: (file, documentType, options) => impl.uploadDocument(file, documentType, options),
  removeDocument: (documentId) => impl.removeDocument(documentId),
  submitKyc: (payload) => impl.submitKyc(payload),
  getKycStatus: () => impl.getKycStatus(),
  getKycTimeline: () => impl.getKycTimeline(),
  /** Demo-only reviewer simulation — a real backend will not provide these. */
  demo: Object.freeze({
    applyMockReviewOutcome: (outcome, payload) => impl.applyMockReviewOutcome(outcome, payload),
    resetMockKyc: (args) => impl.resetMockKyc(args),
  }),
});
