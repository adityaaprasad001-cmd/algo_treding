import { create } from 'zustand';
import { kycService } from '../services/kycService';
import { revokeAllPreviewUrls, revokePreviewUrl } from '../utils/documentPreviews';

/**
 * Dedicated KYC state layer — separate from the trading store and the auth store.
 * Components call these actions (never the mock service directly).
 */
export const useKycStore = create((set, get) => ({
  profile: null,
  loading: false,
  saving: false,
  submitting: false,
  error: null,
  lastLoadedAt: null,

  loadProfile: async ({ defaultEmail } = {}) => {
    set({ loading: true, error: null });
    try {
      const res = await kycService.getKycProfile({ defaultEmail });
      set({ profile: res.profile, loading: false, lastLoadedAt: Date.now() });
      return res;
    } catch (error) {
      set({ loading: false, error: 'Could not load the KYC profile.' });
      return { ok: false, message: error?.message || 'Could not load the KYC profile.' };
    }
  },

  /** Idempotent: loads once; concurrent callers while a load is in flight are ignored. */
  ensureLoaded: async ({ defaultEmail } = {}) => {
    const { profile, loading } = get();
    if (profile || loading) return { ok: true, profile };
    return get().loadProfile({ defaultEmail });
  },

  _runSave: async (method, data) => {
    set({ saving: true, error: null });
    try {
      const res = await kycService[method](data);
      if (res.ok) set({ profile: res.profile, saving: false });
      else set({ saving: false });
      return res;
    } catch (error) {
      set({ saving: false });
      return { ok: false, code: 'ERROR', message: error?.message || 'Unexpected error.' };
    }
  },

  savePersonalDetails: (data) => get()._runSave('savePersonalDetails', data),
  saveIdentityDetails: (data) => get()._runSave('saveIdentityDetails', data),
  saveAddressDetails: (data) => get()._runSave('saveAddressDetails', data),
  saveBankDetails: (data) => get()._runSave('saveBankDetails', data),

  uploadDocument: async (file, documentType, options = {}) => {
    try {
      const res = await kycService.uploadDocument(file, documentType, options);
      if (res.ok) set({ profile: res.profile });
      return res;
    } catch (error) {
      return { ok: false, code: 'ERROR', message: error?.message || 'Upload failed.' };
    }
  },

  removeDocument: async (documentId) => {
    const res = await kycService.removeDocument(documentId);
    if (res.ok) {
      revokePreviewUrl(documentId);
      set({ profile: res.profile });
    }
    return res;
  },

  submitKyc: async ({ declarations } = {}) => {
    set({ submitting: true });
    try {
      const res = await kycService.submitKyc({ declarations });
      if (res.ok) set({ profile: res.profile });
      return res;
    } finally {
      set({ submitting: false });
    }
  },

  applyMockReview: async (outcome, payload) => {
    const res = await kycService.demo.applyMockReviewOutcome(outcome, payload);
    if (res.ok) set({ profile: res.profile });
    return res;
  },

  resetDemo: async ({ defaultEmail } = {}) => {
    revokeAllPreviewUrls();
    const res = await kycService.demo.resetMockKyc({ defaultEmail });
    if (res.ok) set({ profile: res.profile });
    return res;
  },
}));
