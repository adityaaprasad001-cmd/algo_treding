import { create } from 'zustand';
import { securityService } from '../services/securityService';

/** Dedicated account-security state layer (separate from trading, auth and KYC stores). */
export const useSecurityStore = create((set, get) => ({
  overview: null,
  loading: false,
  saving: false,
  mfaSetup: null,
  recoveryCodes: null,
  error: null,

  _applyOverview: (overview) => {
    if (overview) set({ overview });
  },

  loadOverview: async ({ sessionId }) => {
    set({ loading: true, error: null });
    try {
      const res = await securityService.getSecurityOverview({ sessionId });
      set({ overview: res.overview, loading: false });
      return res;
    } catch (error) {
      set({ loading: false, error: error?.message || 'Could not load security settings.' });
      return { ok: false };
    }
  },

  changePassword: async ({ sessionId, currentPassword, newPassword }) => {
    set({ saving: true });
    const res = await securityService.changePassword({ sessionId, currentPassword, newPassword });
    set({ saving: false });
    if (res.ok) get()._applyOverview(res.overview);
    return res;
  },

  beginMfaSetup: async ({ sessionId }) => {
    const res = await securityService.beginMfaSetup({ sessionId });
    if (res.ok) set({ mfaSetup: res.setup, recoveryCodes: null });
    return res;
  },

  cancelMfaSetup: () => set({ mfaSetup: null }),

  confirmMfaSetup: async ({ sessionId, code }) => {
    set({ saving: true });
    const res = await securityService.confirmMfaSetup({ sessionId, code });
    set({ saving: false });
    if (res.ok) {
      get()._applyOverview(res.overview);
      set({ recoveryCodes: res.recoveryCodes, mfaSetup: null });
    }
    return res;
  },

  disableMfa: async ({ sessionId }) => {
    set({ saving: true });
    const res = await securityService.disableMfa({ sessionId });
    set({ saving: false });
    if (res.ok) get()._applyOverview(res.overview);
    return res;
  },

  regenerateRecoveryCodes: async ({ sessionId }) => {
    set({ saving: true });
    const res = await securityService.regenerateRecoveryCodes({ sessionId });
    set({ saving: false });
    if (res.ok) {
      get()._applyOverview(res.overview);
      set({ recoveryCodes: res.recoveryCodes });
    }
    return res;
  },

  revealRecoveryCodes: async ({ sessionId }) => {
    const res = await securityService.revealRecoveryCodes({ sessionId });
    if (res.ok) set({ recoveryCodes: res.recoveryCodes });
    return res;
  },

  clearRecoveryCodes: () => set({ recoveryCodes: null }),

  revokeSession: async ({ sessionId, targetSessionId }) => {
    const res = await securityService.revokeSession({ sessionId, targetSessionId });
    if (res.ok) get()._applyOverview(res.overview);
    return res;
  },

  revokeOtherSessions: async ({ sessionId }) => {
    const res = await securityService.revokeOtherSessions({ sessionId });
    if (res.ok) get()._applyOverview(res.overview);
    return res;
  },

  simulateSessionExpiry: async ({ sessionId }) => securityService.simulateSessionExpiry({ sessionId }),
}));
