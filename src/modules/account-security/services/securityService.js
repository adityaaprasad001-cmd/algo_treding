/**
 * ACCOUNT-SECURITY SERVICE CONTRACT — the only security-settings entry point used by UI/state.
 *
 * getSecurityOverview({ sessionId })               → { ok, overview: SecurityOverview }
 * changePassword({ sessionId, currentPassword, newPassword }) → { ok, overview } | { ok:false, code, message }
 * beginMfaSetup({ sessionId })                     → { ok, setup: { secret, otpauthUrl, demoCode?, issuedAt } }
 * confirmMfaSetup({ sessionId, code })             → { ok, recoveryCodes, overview } | { ok:false, code:'INVALID_CODE', message }
 * disableMfa({ sessionId })                        → { ok, overview }
 * regenerateRecoveryCodes({ sessionId })           → { ok, recoveryCodes: [{ code, used }], overview }
 * revealRecoveryCodes({ sessionId })               → { ok, recoveryCodes }   (demo-only convenience)
 * revokeSession({ sessionId, targetSessionId })    → { ok, revokedCurrent, revokedCount, overview } | { ok:false, code }
 * revokeOtherSessions({ sessionId })               → { ok, revokedCount, overview }
 * getActivityTimeline()                            → { ok, activity: SecurityActivityEvent[] }
 * simulateSessionExpiry({ sessionId })             → { ok }   (demo-only)
 * logout({ sessionId })                            → { ok }
 *
 * SecurityOverview = { mfaEnabled, recoveryCodesRemaining, recoveryCodesTotal, lastLoginAt, lastLoginDevice,
 *                      previousLogin, passwordUpdatedAt, sessions: SessionDescriptor[], activity: SecurityActivityEvent[] }
 */
import { mockSecurityService } from './mockSecurityService';

export const securityService = mockSecurityService;
