/**
 * Authentication domain constants (module AUTH-001).
 * Finite state machine: unauthenticated → authenticating → mfa_required → authenticated
 *                       authenticated → logging_out → unauthenticated
 *                       authenticated → session_expired → (login) → authenticating
 */
export const AUTH_STATUS = Object.freeze({
  UNAUTHENTICATED: 'unauthenticated',
  AUTHENTICATING: 'authenticating',
  MFA_REQUIRED: 'mfa_required',
  AUTHENTICATED: 'authenticated',
  SESSION_EXPIRED: 'session_expired',
  LOGGING_OUT: 'logging_out',
});

export const AUTH_ERROR_CODE = Object.freeze({
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  RATE_LIMITED: 'RATE_LIMITED',
  INVALID_CODE: 'INVALID_CODE',
  CHALLENGE_EXPIRED: 'CHALLENGE_EXPIRED',
  CHALLENGE_LOCKED: 'CHALLENGE_LOCKED',
  NO_CHALLENGE: 'NO_CHALLENGE',
  INVALID_RECOVERY_CODE: 'INVALID_RECOVERY_CODE',
  INVALID_TOKEN: 'INVALID_TOKEN',
  EXPIRED_TOKEN: 'EXPIRED_TOKEN',
  WEAK_PASSWORD: 'WEAK_PASSWORD',
  INVALID_CURRENT_PASSWORD: 'INVALID_CURRENT_PASSWORD',
  SESSION_NOT_FOUND: 'SESSION_NOT_FOUND',
});

/**
 * SYNTHETIC mock credentials — documented for local testing only.
 * These are NOT secure secrets: the mock service compares them in plain text in memory.
 * The real backend must verify credentials server-side and never return them to the client.
 */
export const MOCK_CREDENTIALS = Object.freeze({
  email: 'owner@algocontrol.demo',
  password: 'AlgoControl#2026',
  mfaCode: '482913',
});

/** Synthetic one-time recovery codes seeded into the mock account. */
export const MOCK_RECOVERY_CODES = Object.freeze([
  'AC-2F7KQ-9MX4D',
  'AC-7QH3P-K2LVN',
  'AC-9RTW5-B8YCJ',
  'AC-4NLD8-S6GEA',
  'AC-6KPU2-H3FQM',
  'AC-3VXE7-R9TKZ',
  'AC-8BYS4-W1NCJ',
  'AC-5MGQ9-D4LHP',
  'AC-1HZT6-Y7AER',
  'AC-2CWN3-X5UKM',
]);

/** Session lifetime policy for the mock (absolute + idle). */
export const SESSION_POLICY = Object.freeze({
  absoluteTimeoutMs: 8 * 60 * 60 * 1000,
  idleTimeoutMs: 30 * 60 * 1000,
  activityThrottleMs: 5000,
});

export const MFA_CHALLENGE_POLICY = Object.freeze({
  ttlMs: 5 * 60 * 1000,
  maxAttempts: 5,
});

export const PASSWORD_RESET_POLICY = Object.freeze({
  tokenTtlMs: 30 * 60 * 1000,
});

export const PASSWORD_POLICY = Object.freeze({
  minLength: 10,
  minCharacterClasses: 3,
});

/**
 * Key for a NON-SECRET demo marker kept in sessionStorage (never localStorage).
 * It contains only the mock session descriptor (user id, email, expiry) so a page refresh
 * can demonstrate session bootstrap. It is not a credential or security token; the real
 * backend must use httpOnly, Secure, SameSite cookies instead.
 */
export const SESSION_STORAGE_KEY = 'algocontrol.auth.mockSession';

/** Demo-only reset tokens that render the invalid / expired link states. */
export const DEMO_RESET_TOKENS = Object.freeze({
  expired: 'expired-demo-token',
  invalid: 'invalid-demo-token',
});
