/**
 * MOCK ACCOUNT-SECURITY SERVICE — frontend demonstration only (AUTH-001 §10).
 *
 * Composes the in-memory mock auth service (sessions, MFA state, recovery codes, activity
 * log) into the Security Settings contract. Nothing here is real security: MFA codes are a
 * fixed demo value, sessions are in-memory objects and recovery codes are regenerated on
 * every page load. Replace with backend calls (same contract) in the next phase.
 */
import { mockAuthService, pushSecurityActivity } from '../../auth/services/mockAuthService';
import {
  DEMO_MFA_ACCOUNT,
  DEMO_MFA_CODE,
  DEMO_MFA_ISSUER,
  DEMO_MFA_SECRET,
  RECOVERY_CODE_COUNT,
} from '../constants/securityConstants';

const config = { latencyMs: 400 };
export function configureMockSecurity(overrides = {}) {
  Object.assign(config, overrides);
}
const wait = (ms = config.latencyMs) => new Promise((resolve) => setTimeout(resolve, ms));

function toOverview(sessionId) {
  const mfa = mockAuthService.getMfaState();
  const lastLogin = mockAuthService.getLastLogin();
  return {
    mfaEnabled: mfa.mfaEnabled,
    recoveryCodesRemaining: mfa.recoveryCodesRemaining,
    recoveryCodesTotal: RECOVERY_CODE_COUNT,
    lastLoginAt: lastLogin.lastLoginAt,
    lastLoginDevice: lastLogin.lastLoginDevice,
    previousLogin: lastLogin.previousLogin,
    passwordUpdatedAt: mockAuthService.getPasswordUpdatedAt(),
    sessions: mockAuthService.listSessions({ sessionId }),
    activity: mockAuthService.getSecurityActivity(),
  };
}

export const mockSecurityService = {
  async getSecurityOverview({ sessionId }) {
    await wait();
    return { ok: true, overview: toOverview(sessionId) };
  },

  async changePassword({ sessionId, currentPassword, newPassword }) {
    const res = await mockAuthService.changePassword({ sessionId, currentPassword, newPassword });
    return res.ok ? { ok: true, overview: toOverview(sessionId) } : res;
  },

  async beginMfaSetup({ sessionId }) {
    await wait();
    const setup = {
      secret: DEMO_MFA_SECRET,
      otpauthUrl: `otpauth://totp/${DEMO_MFA_ISSUER}:${DEMO_MFA_ACCOUNT}?secret=${DEMO_MFA_SECRET}&issuer=${DEMO_MFA_ISSUER}`,
      demoCode: DEMO_MFA_CODE,
      issuedAt: new Date().toISOString(),
    };
    return { ok: true, setup };
  },

  async confirmMfaSetup({ sessionId, code }) {
    await wait();
    if (String(code || '').trim() !== DEMO_MFA_CODE) {
      pushSecurityActivity({ type: 'mfa_failed', label: 'Incorrect setup code', detail: 'MFA setup verification failed (demo)', tone: 'warning' });
      return { ok: false, code: 'INVALID_CODE', message: 'That code does not match the demo authenticator. Enter the demo code shown above.' };
    }
    mockAuthService.setMfaEnabled(true);
    const recoveryCodes = mockAuthService.regenerateRecoveryCodes();
    pushSecurityActivity({ type: 'mfa_enabled', label: 'Two-step verification enabled', detail: 'Authenticator app (simulated) · new recovery codes issued', tone: 'success' });
    return { ok: true, recoveryCodes: recoveryCodes.map((code) => ({ code, used: false })), overview: toOverview(sessionId) };
  },

  async disableMfa({ sessionId }) {
    await wait();
    mockAuthService.setMfaEnabled(false);
    pushSecurityActivity({ type: 'mfa_disabled', label: 'Two-step verification disabled', detail: 'Sign-in will no longer prompt for a code (demo)', tone: 'warning' });
    return { ok: true, overview: toOverview(sessionId) };
  },

  async regenerateRecoveryCodes({ sessionId }) {
    await wait();
    const codes = mockAuthService.regenerateRecoveryCodes();
    pushSecurityActivity({ type: 'recovery_regenerated', label: 'Recovery codes regenerated', detail: 'Previous codes invalidated (demo)', tone: 'info' });
    return { ok: true, recoveryCodes: codes.map((code) => ({ code, used: false })), overview: toOverview(sessionId) };
  },

  /** Demo convenience: re-displays unused codes. A real backend never re-shows recovery codes. */
  async revealRecoveryCodes({ sessionId }) {
    await wait(Math.min(config.latencyMs, 250));
    const codes = mockAuthService.getRecoveryCodes();
    return { ok: true, recoveryCodes: codes };
  },

  async revokeSession({ sessionId, targetSessionId }) {
    const res = await mockAuthService.revokeSession({ sessionId, targetSessionId });
    return res.ok ? { ...res, overview: toOverview(sessionId) } : res;
  },

  async revokeOtherSessions({ sessionId }) {
    const res = await mockAuthService.revokeOtherSessions({ sessionId });
    return { ...res, overview: toOverview(sessionId) };
  },

  async getActivityTimeline() {
    await wait(Math.min(config.latencyMs, 200));
    return { ok: true, activity: mockAuthService.getSecurityActivity() };
  },

  async simulateSessionExpiry({ sessionId }) {
    await wait(Math.min(config.latencyMs, 250));
    const res = await mockAuthService.expireSession({ sessionId, reason: 'simulated' });
    return res;
  },

  async logout({ sessionId }) {
    return mockAuthService.logout({ sessionId });
  },
};
