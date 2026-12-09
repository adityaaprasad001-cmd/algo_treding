/**
 * AUTHENTICATION SERVICE CONTRACT — the only auth entry point used by UI and state layers.
 *
 * Swapping the mock for the real backend means replacing the implementation object below
 * (e.g. with a fetch/WebSocket adapter). Every method is async and resolves to a
 * predictable `{ ok: true, ...payload }` or `{ ok: false, code, message }` shape.
 *
 * Methods
 * -------
 * restoreSession()                               → { ok, session, user } | { ok:false }
 * login({ email, password })                     → { ok, stage:'mfa_required', challenge, user } | { ok, stage:'authenticated', session, user } | { ok:false, code }
 * verifyMfa({ challengeId, code })               → { ok, session, user } | { ok:false, code, attemptsRemaining? }
 * verifyRecoveryCode({ challengeId, code })      → { ok, session, user } | { ok:false, code }
 * resendMfa({ challengeId })                     → { ok, challenge } | { ok:false, code }
 * cancelChallenge({ challengeId })               → { ok }
 * requestPasswordReset({ email })                → { ok, message, demoToken? }   (generic — no user enumeration)
 * validateResetToken({ token })                  → { ok, valid, email? } | { ok:false, code, message }
 * resetPassword({ token, newPassword })          → { ok } | { ok:false, code, message }
 * changePassword({ sessionId, currentPassword, newPassword }) → { ok } | { ok:false, code, message }
 * logout({ sessionId })                          → { ok }
 * expireSession({ sessionId, reason })           → { ok }
 * touchSession({ sessionId })                    → { ok }
 * getSessionPolicy()                             → { absoluteTimeoutMs, idleTimeoutMs, activityThrottleMs }
 * listSessions({ sessionId })                    → SessionDescriptor[]
 * revokeSession({ sessionId, targetSessionId })  → { ok, revokedCurrent, revokedCount } | { ok:false, code }
 * revokeOtherSessions({ sessionId })             → { ok, revokedCount }
 * getLastLogin()                                 → { lastLoginAt, lastLoginDevice, previousLogin }
 * getSecurityActivity()                          → SecurityActivityEvent[]
 * getMfaState() / setMfaEnabled(bool) / getRecoveryCodes() / regenerateRecoveryCodes() / getPasswordUpdatedAt()
 *
 * A `challenge` is { id, userId, maskedDestination, issuedAt, expiresAt, attemptsRemaining } — never the code.
 * A `user` is the public profile (id, email, displayName, initials, mfaEnabled, …) — never the password.
 */
import { mockAuthService } from './mockAuthService';

export const authService = mockAuthService;
