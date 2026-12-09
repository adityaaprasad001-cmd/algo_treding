/**
 * MOCK AUTHENTICATION SERVICE — frontend demonstration only (AUTH-001).
 *
 * This module simulates the authentication backend entirely in browser memory so the UI
 * can be exercised end-to-end. It is NOT secure authentication:
 *   - credentials are compared in plain text against documented synthetic constants;
 *   - MFA is a fixed demo code (no TOTP/HOTP verification takes place);
 *   - sessions are in-memory objects plus a non-secret sessionStorage demo marker;
 *   - password reset "emails" are never sent; a demo token is returned to the UI instead.
 *
 * The UI and the auth store import ONLY `authService.js`, which currently re-exports this
 * implementation. The future backend replaces this file with HTTP calls that preserve the
 * same method signatures and `{ ok, ... }` response shapes.
 */
import {
  AUTH_ERROR_CODE,
  DEMO_RESET_TOKENS,
  MFA_CHALLENGE_POLICY,
  MOCK_CREDENTIALS,
  MOCK_RECOVERY_CODES,
  PASSWORD_POLICY,
  PASSWORD_RESET_POLICY,
  SESSION_POLICY,
  SESSION_STORAGE_KEY,
} from '../constants/authConstants';
import { evaluatePasswordStrength } from '../utils/passwordStrength';
import { maskEmail } from '../utils/authValidation';

/* ------------------------------------------------------------------ */
/* Configuration (tests may shorten TTLs / latency)                     */
/* ------------------------------------------------------------------ */
const config = {
  latencyMs: 450,
  challengeTtlMs: MFA_CHALLENGE_POLICY.ttlMs,
  resetTokenTtlMs: PASSWORD_RESET_POLICY.tokenTtlMs,
  absoluteTimeoutMs: SESSION_POLICY.absoluteTimeoutMs,
  idleTimeoutMs: SESSION_POLICY.idleTimeoutMs,
  activityThrottleMs: SESSION_POLICY.activityThrottleMs,
};

export function configureMockAuth(overrides = {}) {
  Object.assign(config, overrides);
}

const wait = (ms = config.latencyMs) => new Promise((resolve) => setTimeout(resolve, ms));
const nowIso = () => new Date().toISOString();

let seq = 4100;
const nextId = (prefix) => `${prefix}-${++seq}`;

/* ------------------------------------------------------------------ */
/* Synthetic account directory                                          */
/* ------------------------------------------------------------------ */
const syntheticOwner = {
  id: 'USR-0001',
  email: MOCK_CREDENTIALS.email,
  password: MOCK_CREDENTIALS.password,
  displayName: 'Arjun Mehta',
  initials: 'AM',
  mfaEnabled: true,
  createdAt: '2026-11-02T09:15:00.000Z',
  passwordUpdatedAt: '2026-11-02T09:15:00.000Z',
};

const users = new Map([[syntheticOwner.id, { ...syntheticOwner }]]);

function toPublicUser(user) {
  const { password, ...publicUser } = user;
  return publicUser;
}

function findUserByEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  for (const user of users.values()) {
    if (user.email.toLowerCase() === normalized) return user;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Device detection (display only)                                      */
/* ------------------------------------------------------------------ */
function detectDevice() {
  let ua = '';
  try {
    ua = typeof navigator !== 'undefined' && navigator.userAgent ? navigator.userAgent : '';
  } catch {
    ua = '';
  }
  if (!ua) return { label: 'This device', browser: 'Unknown browser', os: 'Unknown OS', deviceType: 'desktop' };
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
    ? 'Opera'
    : /Firefox\//.test(ua)
    ? 'Firefox'
    : /Chrome\//.test(ua)
    ? 'Chrome'
    : /Safari\//.test(ua)
    ? 'Safari'
    : 'Browser';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Mac OS X/.test(ua)
    ? 'macOS'
    : /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad/.test(ua)
    ? 'iOS'
    : /Linux/.test(ua)
    ? 'Linux'
    : 'Unknown OS';
  const deviceType = /Mobi|Android|iPhone|iPad/.test(ua) ? 'mobile' : 'desktop';
  return { label: `${browser} · ${os}`, browser, os, deviceType };
}

/* ------------------------------------------------------------------ */
/* Session storage boundary — non-secret demo marker only               */
/* ------------------------------------------------------------------ */
const memoryStorage = (() => {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
})();

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) return window.sessionStorage;
  } catch {
    /* fall through to memory */
  }
  return memoryStorage;
}

function persistMarker(session) {
  // Never resurrect a session that has already been terminated (logout/expiry race).
  if (session && sessions && !sessions.has(session.id)) return;
  try {
    getStorage().setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        v: 1,
        sid: session.id,
        uid: session.userId,
        email: session.email,
        iat: session.issuedAt,
        exp: session.expiresAt,
        idleExp: session.idleExpiresAt,
        lat: session.lastActiveAt,
        dev: session.device,
      })
    );
  } catch {
    /* storage unavailable — session stays in memory only */
  }
}

/** Removes the persisted marker when it belongs to `sessionId` (or when it is unreadable). */
function dropMarkerFor(sessionId) {
  try {
    const raw = getStorage().getItem(SESSION_STORAGE_KEY);
    if (!raw || JSON.parse(raw).sid === sessionId) clearMarker();
  } catch {
    clearMarker();
  }
}

function clearMarker() {
  try {
    getStorage().removeItem(SESSION_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* Sessions                                                             */
/* ------------------------------------------------------------------ */
const sessions = new Map();

function seedDemoSessions() {
  const base = Date.now();
  const seeds = [
    {
      id: 'SES-9001',
      device: { label: 'Safari · macOS', browser: 'Safari', os: 'macOS', deviceType: 'desktop' },
      location: 'Pune, IN',
      ip: '49.36.•••.••',
      lastActiveAt: new Date(base - 2 * 3600e3).toISOString(),
      issuedAt: new Date(base - 26 * 3600e3).toISOString(),
    },
    {
      id: 'SES-9002',
      device: { label: 'Chrome · Android', browser: 'Chrome', os: 'Android', deviceType: 'mobile' },
      location: 'Bengaluru, IN',
      ip: '106.51.•••.••',
      lastActiveAt: new Date(base - 3 * 86400e3).toISOString(),
      issuedAt: new Date(base - 4 * 86400e3).toISOString(),
    },
  ];
  for (const seed of seeds) {
    sessions.set(seed.id, {
      id: seed.id,
      userId: syntheticOwner.id,
      email: syntheticOwner.email,
      issuedAt: seed.issuedAt,
      expiresAt: new Date(base + config.absoluteTimeoutMs).toISOString(),
      idleExpiresAt: new Date(base + config.idleTimeoutMs).toISOString(),
      lastActiveAt: seed.lastActiveAt,
      device: seed.device,
      location: seed.location,
      ip: seed.ip,
      isDemoSeed: true,
    });
  }
}
seedDemoSessions();

function createSession(user) {
  const issuedAtMs = Date.now();
  const session = {
    id: nextId('SES'),
    userId: user.id,
    email: user.email,
    issuedAt: new Date(issuedAtMs).toISOString(),
    expiresAt: new Date(issuedAtMs + config.absoluteTimeoutMs).toISOString(),
    idleExpiresAt: new Date(issuedAtMs + config.idleTimeoutMs).toISOString(),
    lastActiveAt: new Date(issuedAtMs).toISOString(),
    device: detectDevice(),
    location: 'This device',
    ip: 'Current session',
    isDemoSeed: false,
  };
  sessions.set(session.id, session);
  return session;
}

function requireSession(sessionId) {
  const session = sessions.get(sessionId);
  if (!session) return null;
  return session;
}

/* ------------------------------------------------------------------ */
/* MFA challenges & recovery codes                                      */
/* ------------------------------------------------------------------ */
const challenges = new Map();

let recoveryCodes = MOCK_RECOVERY_CODES.map((code) => ({ code, used: false }));

function createChallenge(user) {
  const issuedAtMs = Date.now();
  const challenge = {
    id: nextId('MFA'),
    userId: user.id,
    code: MOCK_CREDENTIALS.mfaCode,
    maskedDestination: maskEmail(user.email),
    issuedAt: new Date(issuedAtMs).toISOString(),
    expiresAt: new Date(issuedAtMs + config.challengeTtlMs).toISOString(),
    attemptsRemaining: MFA_CHALLENGE_POLICY.maxAttempts,
  };
  challenges.set(challenge.id, challenge);
  return challenge;
}

function publicChallenge(challenge) {
  const { code, ...rest } = challenge;
  return rest;
}

const RECOVERY_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomRecoveryBlock(len = 5) {
  let out = '';
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  const values = new Uint32Array(len);
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    cryptoObj.getRandomValues(values);
  } else {
    for (let i = 0; i < len; i += 1) values[i] = Math.floor(Math.random() * 0xffffffff);
  }
  for (let i = 0; i < len; i += 1) out += RECOVERY_ALPHABET[values[i] % RECOVERY_ALPHABET.length];
  return out;
}

function generateRecoveryCodes(count = 10) {
  return Array.from({ length: count }, () => ({ code: `AC-${randomRecoveryBlock()}-${randomRecoveryBlock()}`, used: false }));
}

/* ------------------------------------------------------------------ */
/* Password reset tokens                                                */
/* ------------------------------------------------------------------ */
const resetTokens = new Map();

function resolveResetToken(token) {
  const value = String(token || '').trim();
  if (!value) return { valid: false, code: AUTH_ERROR_CODE.INVALID_TOKEN };
  if (value === DEMO_RESET_TOKENS.expired) return { valid: false, code: AUTH_ERROR_CODE.EXPIRED_TOKEN };
  if (value === DEMO_RESET_TOKENS.invalid) return { valid: false, code: AUTH_ERROR_CODE.INVALID_TOKEN };
  const record = resetTokens.get(value);
  if (!record) return { valid: false, code: AUTH_ERROR_CODE.INVALID_TOKEN };
  if (record.used) return { valid: false, code: AUTH_ERROR_CODE.INVALID_TOKEN };
  if (Date.parse(record.expiresAt) <= Date.now()) return { valid: false, code: AUTH_ERROR_CODE.EXPIRED_TOKEN };
  return { valid: true, record };
}

/* ------------------------------------------------------------------ */
/* Security activity log (shared with the account-security mock)        */
/* ------------------------------------------------------------------ */
const securityActivity = [];

export function pushSecurityActivity({ type, label, detail = '', tone = 'info', at = nowIso() }) {
  securityActivity.unshift({ id: nextId('ACT'), at, type, label, detail, tone });
  if (securityActivity.length > 60) securityActivity.pop();
}

(function seedActivity() {
  const base = Date.now();
  pushSecurityActivity({ type: 'password', label: 'Password updated', detail: 'Account password changed by owner', tone: 'info', at: new Date(base - 9 * 86400e3).toISOString() });
  pushSecurityActivity({ type: 'recovery_code', label: 'Recovery code used', detail: 'One-time code consumed during sign-in', tone: 'warning', at: new Date(base - 4 * 86400e3).toISOString() });
  pushSecurityActivity({ type: 'login', label: 'Signed in', detail: 'Chrome · Windows · Pune, IN', tone: 'success', at: new Date(base - 26 * 3600e3).toISOString() });
})();

// Seed consistent with the pre-seeded activity entry "Signed in · 26h ago" (see seedActivity),
// so a session restored after a reload still shows a meaningful last sign-in.
let lastLoginAt = new Date(Date.now() - 26 * 3600e3).toISOString();
let lastLoginDevice = 'Chrome · Windows';
let previousLogin = { at: new Date(Date.now() - 3 * 86400e3 - 26 * 3600e3).toISOString(), device: 'Safari · macOS' };

/* ------------------------------------------------------------------ */
/* Sign-in helpers                                                      */
/* ------------------------------------------------------------------ */
function finalizeSignIn(user, method) {
  const session = createSession(user);
  if (lastLoginAt) previousLogin = { at: lastLoginAt, device: lastLoginDevice };
  lastLoginAt = session.issuedAt;
  lastLoginDevice = session.device.label;
  persistMarker(session);
  pushSecurityActivity({
    type: 'login',
    label: 'Signed in',
    detail: method === 'recovery' ? `Recovery code used for MFA · ${session.device.label}` : `MFA verified · ${session.device.label}`,
    tone: 'success',
  });
  return { ok: true, stage: 'authenticated', session, user: toPublicUser(user) };
}

/* ------------------------------------------------------------------ */
/* Public mock API                                                      */
/* ------------------------------------------------------------------ */
export const mockAuthService = {
  async restoreSession() {
    await wait(Math.min(config.latencyMs, 250));
    let raw = null;
    try {
      raw = getStorage().getItem(SESSION_STORAGE_KEY);
    } catch {
      raw = null;
    }
    if (!raw) return { ok: false, reason: 'NO_SESSION' };
    try {
      const marker = JSON.parse(raw);
      const now = Date.now();
      if (!marker.sid || !marker.uid || Date.parse(marker.exp) <= now || Date.parse(marker.idleExp) <= now) {
        clearMarker();
        return { ok: false, reason: 'EXPIRED' };
      }
      let session = sessions.get(marker.sid);
      if (!session) {
        session = {
          id: marker.sid,
          userId: marker.uid,
          email: marker.email,
          issuedAt: marker.iat,
          expiresAt: marker.exp,
          idleExpiresAt: marker.idleExp,
          lastActiveAt: marker.lat || marker.iat,
          device: marker.dev || detectDevice(),
          location: 'This device',
          ip: 'Current session',
          isDemoSeed: false,
          restored: true,
        };
        sessions.set(session.id, session);
      }
      const user = users.get(session.userId);
      if (!user) {
        clearMarker();
        return { ok: false, reason: 'NO_USER' };
      }
      return { ok: true, session, user: toPublicUser(user) };
    } catch {
      clearMarker();
      return { ok: false, reason: 'INVALID' };
    }
  },

  async login({ email, password }) {
    await wait();
    const user = findUserByEmail(email);
    if (!user || user.password !== String(password || '')) {
      pushSecurityActivity({ type: 'login_failed', label: 'Failed sign-in attempt', detail: 'Invalid email or password', tone: 'danger' });
      return { ok: false, code: AUTH_ERROR_CODE.INVALID_CREDENTIALS, message: 'Email or password is incorrect.' };
    }
    if (user.mfaEnabled) {
      const challenge = createChallenge(user);
      return { ok: true, stage: 'mfa_required', challenge: publicChallenge(challenge), user: toPublicUser(user) };
    }
    return finalizeSignIn(user, 'password');
  },

  async verifyMfa({ challengeId, code }) {
    await wait();
    const challenge = challenges.get(challengeId);
    if (!challenge) {
      return { ok: false, code: AUTH_ERROR_CODE.NO_CHALLENGE, message: 'No verification is pending. Sign in again.' };
    }
    if (Date.now() > Date.parse(challenge.expiresAt)) {
      challenges.delete(challengeId);
      return { ok: false, code: AUTH_ERROR_CODE.CHALLENGE_EXPIRED, message: 'This code has expired. Request a new code.' };
    }
    if (challenge.attemptsRemaining <= 0) {
      return { ok: false, code: AUTH_ERROR_CODE.CHALLENGE_LOCKED, message: 'Too many incorrect attempts. Request a new code.', attemptsRemaining: 0 };
    }
    if (String(code || '').trim() !== challenge.code) {
      challenge.attemptsRemaining -= 1;
      pushSecurityActivity({ type: 'mfa_failed', label: 'Incorrect verification code', detail: `${challenge.attemptsRemaining} attempt(s) remaining`, tone: 'warning' });
      const locked = challenge.attemptsRemaining <= 0;
      return {
        ok: false,
        code: locked ? AUTH_ERROR_CODE.CHALLENGE_LOCKED : AUTH_ERROR_CODE.INVALID_CODE,
        message: locked
          ? 'Too many incorrect attempts. Request a new code.'
          : `Incorrect code. ${challenge.attemptsRemaining} attempt${challenge.attemptsRemaining === 1 ? '' : 's'} remaining.`,
        attemptsRemaining: challenge.attemptsRemaining,
      };
    }
    challenges.delete(challengeId);
    const user = users.get(challenge.userId);
    if (!user) return { ok: false, code: AUTH_ERROR_CODE.NO_CHALLENGE, message: 'Account no longer available.' };
    return finalizeSignIn(user, 'mfa');
  },

  async verifyRecoveryCode({ challengeId, code }) {
    await wait();
    const challenge = challenges.get(challengeId);
    if (!challenge) {
      return { ok: false, code: AUTH_ERROR_CODE.NO_CHALLENGE, message: 'No verification is pending. Sign in again.' };
    }
    if (Date.now() > Date.parse(challenge.expiresAt)) {
      challenges.delete(challengeId);
      return { ok: false, code: AUTH_ERROR_CODE.CHALLENGE_EXPIRED, message: 'This challenge has expired. Sign in again.' };
    }
    const normalized = String(code || '').trim().toUpperCase();
    const match = recoveryCodes.find((entry) => !entry.used && entry.code.toUpperCase() === normalized);
    if (!match) {
      pushSecurityActivity({ type: 'recovery_failed', label: 'Invalid recovery code', detail: 'Code unknown or already used', tone: 'warning' });
      return { ok: false, code: AUTH_ERROR_CODE.INVALID_RECOVERY_CODE, message: 'That recovery code is invalid or has already been used.' };
    }
    match.used = true;
    challenges.delete(challengeId);
    const user = users.get(challenge.userId);
    if (!user) return { ok: false, code: AUTH_ERROR_CODE.NO_CHALLENGE, message: 'Account no longer available.' };
    return finalizeSignIn(user, 'recovery');
  },

  async resendMfa({ challengeId }) {
    await wait();
    const previous = challenges.get(challengeId);
    const userId = previous?.userId;
    if (previous) challenges.delete(challengeId);
    const user = userId ? users.get(userId) : null;
    if (!user) return { ok: false, code: AUTH_ERROR_CODE.NO_CHALLENGE, message: 'No verification is pending. Sign in again.' };
    const challenge = createChallenge(user);
    return { ok: true, challenge: publicChallenge(challenge) };
  },

  async cancelChallenge({ challengeId }) {
    if (challengeId) challenges.delete(challengeId);
    return { ok: true };
  },

  async requestPasswordReset({ email }) {
    await wait();
    const user = findUserByEmail(email);
    let demoToken = null;
    if (user) {
      const token = nextId('RST');
      resetTokens.set(token, {
        email: user.email,
        expiresAt: new Date(Date.now() + config.resetTokenTtlMs).toISOString(),
        used: false,
      });
      demoToken = token;
      pushSecurityActivity({ type: 'password_reset_requested', label: 'Password reset requested', detail: maskEmail(user.email), tone: 'info' });
    }
    // Generic response regardless of account existence (no user enumeration).
    return {
      ok: true,
      message: 'If an account exists for that email, a password reset link has been sent.',
      demoToken,
    };
  },

  async validateResetToken({ token }) {
    await wait(Math.min(config.latencyMs, 300));
    const result = resolveResetToken(token);
    if (!result.valid) {
      return { ok: false, valid: false, code: result.code, message: result.code === AUTH_ERROR_CODE.EXPIRED_TOKEN ? 'This reset link has expired.' : 'This reset link is invalid.' };
    }
    return { ok: true, valid: true, email: maskEmail(result.record.email) };
  },

  async resetPassword({ token, newPassword }) {
    await wait();
    const result = resolveResetToken(token);
    if (!result.valid) {
      return { ok: false, code: result.code, message: result.code === AUTH_ERROR_CODE.EXPIRED_TOKEN ? 'This reset link has expired.' : 'This reset link is invalid.' };
    }
    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.isAcceptable) {
      return { ok: false, code: AUTH_ERROR_CODE.WEAK_PASSWORD, message: `Use at least ${PASSWORD_POLICY.minLength} characters with uppercase, lowercase, number or symbol (3 of 4).` };
    }
    const user = findUserByEmail(result.record.email);
    if (!user) return { ok: false, code: AUTH_ERROR_CODE.INVALID_TOKEN, message: 'This reset link is invalid.' };
    user.password = String(newPassword);
    user.passwordUpdatedAt = nowIso();
    result.record.used = true;
    resetTokens.delete(token);
    pushSecurityActivity({ type: 'password', label: 'Password reset', detail: 'Password changed using a reset link', tone: 'info' });
    return { ok: true };
  },

  async changePassword({ sessionId, currentPassword, newPassword }) {
    await wait();
    const session = requireSession(sessionId);
    if (!session) return { ok: false, code: AUTH_ERROR_CODE.SESSION_NOT_FOUND, message: 'Session not found. Sign in again.' };
    const user = users.get(session.userId);
    if (!user) return { ok: false, code: AUTH_ERROR_CODE.SESSION_NOT_FOUND, message: 'Session not found. Sign in again.' };
    if (user.password !== String(currentPassword || '')) {
      pushSecurityActivity({ type: 'password_failed', label: 'Password change rejected', detail: 'Current password did not match', tone: 'warning' });
      return { ok: false, code: AUTH_ERROR_CODE.INVALID_CURRENT_PASSWORD, message: 'Current password is incorrect.' };
    }
    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.isAcceptable) {
      return { ok: false, code: AUTH_ERROR_CODE.WEAK_PASSWORD, message: `Use at least ${PASSWORD_POLICY.minLength} characters with uppercase, lowercase, number or symbol (3 of 4).` };
    }
    user.password = String(newPassword);
    user.passwordUpdatedAt = nowIso();
    pushSecurityActivity({ type: 'password', label: 'Password updated', detail: 'Account password changed by owner', tone: 'info' });
    return { ok: true };
  },

  async logout({ sessionId }) {
    // Drop the persisted marker synchronously first, so no in-flight activity touch can
    // re-persist it while the simulated latency elapses; the in-memory session goes after.
    dropMarkerFor(sessionId);
    await wait(Math.min(config.latencyMs, 300));
    const session = sessions.get(sessionId);
    if (session) {
      sessions.delete(sessionId);
      pushSecurityActivity({ type: 'logout', label: 'Signed out', detail: session.device?.label || 'This device', tone: 'info' });
    }
    // Always drop the persisted marker for this session — even if the in-memory session is
    // already gone (e.g. after a reload or expiry) — so a reload can never resurrect it.
    dropMarkerFor(sessionId);
    return { ok: true };
  },

  async expireSession({ sessionId, reason = 'simulated' }) {
    const session = sessions.get(sessionId);
    if (session) sessions.delete(sessionId);
    clearMarker();
    const label = reason === 'idle' ? 'Session expired (inactivity)' : reason === 'absolute' ? 'Session expired (maximum lifetime)' : 'Session expired (simulated)';
    pushSecurityActivity({ type: 'session_expired', label, detail: session?.device?.label || 'This device', tone: 'warning' });
    return { ok: true };
  },

  async touchSession({ sessionId }) {
    const session = sessions.get(sessionId);
    if (!session) return { ok: false };
    session.lastActiveAt = nowIso();
    session.idleExpiresAt = new Date(Date.now() + config.idleTimeoutMs).toISOString();
    persistMarker(session);
    return { ok: true };
  },

  getSessionPolicy() {
    return {
      absoluteTimeoutMs: config.absoluteTimeoutMs,
      idleTimeoutMs: config.idleTimeoutMs,
      activityThrottleMs: config.activityThrottleMs,
    };
  },

  listSessions({ sessionId }) {
    const current = sessions.get(sessionId);
    const userId = current?.userId;
    return [...sessions.values()]
      .filter((s) => !userId || s.userId === userId)
      .sort((a, b) => Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt))
      .map((s) => ({
        id: s.id,
        deviceLabel: s.device?.label || 'Unknown device',
        browser: s.device?.browser || 'Unknown',
        os: s.device?.os || 'Unknown',
        deviceType: s.device?.deviceType || 'desktop',
        location: s.location || '—',
        ip: s.ip || '—',
        issuedAt: s.issuedAt,
        lastActiveAt: s.lastActiveAt,
        isCurrent: s.id === sessionId,
      }));
  },

  async revokeSession({ sessionId, targetSessionId }) {
    await wait(Math.min(config.latencyMs, 300));
    const target = sessions.get(targetSessionId);
    if (!target) return { ok: false, code: AUTH_ERROR_CODE.SESSION_NOT_FOUND, message: 'Session not found.' };
    sessions.delete(targetSessionId);
    pushSecurityActivity({ type: 'session_revoked', label: 'Session revoked', detail: `${target.device?.label || 'Device'} · ${target.location || ''}`.trim(), tone: 'warning' });
    return { ok: true, revokedCurrent: targetSessionId === sessionId, revokedCount: 1 };
  },

  async revokeOtherSessions({ sessionId }) {
    await wait(Math.min(config.latencyMs, 300));
    const current = sessions.get(sessionId);
    let revokedCount = 0;
    for (const [id, s] of [...sessions.entries()]) {
      if (id !== sessionId && (!current || s.userId === current.userId)) {
        sessions.delete(id);
        revokedCount += 1;
      }
    }
    if (revokedCount > 0) {
      pushSecurityActivity({ type: 'session_revoked', label: 'Signed out of other sessions', detail: `${revokedCount} session(s) revoked`, tone: 'warning' });
    }
    return { ok: true, revokedCount };
  },

  getLastLogin() {
    return {
      lastLoginAt,
      lastLoginDevice,
      previousLogin,
    };
  },

  getSecurityActivity() {
    return securityActivity.map((entry) => ({ ...entry }));
  },

  /* MFA management (consumed by the account-security mock) */
  getMfaState(userId = syntheticOwner.id) {
    const user = users.get(userId);
    return {
      mfaEnabled: Boolean(user?.mfaEnabled),
      recoveryCodesRemaining: recoveryCodes.filter((entry) => !entry.used).length,
    };
  },

  setMfaEnabled(enabled, userId = syntheticOwner.id) {
    const user = users.get(userId);
    if (user) user.mfaEnabled = Boolean(enabled);
    return { ok: true };
  },

  getRecoveryCodes() {
    return recoveryCodes.map((entry) => ({ ...entry }));
  },

  regenerateRecoveryCodes() {
    recoveryCodes = generateRecoveryCodes(10);
    return recoveryCodes.map((entry) => entry.code);
  },

  getPasswordUpdatedAt(userId = syntheticOwner.id) {
    return users.get(userId)?.passwordUpdatedAt || null;
  },
};

export const __mockAuthInternals = {
  get users() {
    return users;
  },
  get sessions() {
    return sessions;
  },
  get recoveryCodes() {
    return recoveryCodes;
  },
};
