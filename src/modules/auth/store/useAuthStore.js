import { create } from 'zustand';
import { authService } from '../services/authService';
import { AUTH_STATUS, SESSION_POLICY } from '../constants/authConstants';

let idleTimerId = null;
let absoluteTimerId = null;
let activityBound = false;
let lastTouchWallMs = 0;
let bootstrapPromise = null;

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'];

function canUseWindow() {
  return typeof window !== 'undefined' && typeof window.addEventListener === 'function';
}

function clearTimers() {
  if (idleTimerId) clearTimeout(idleTimerId);
  if (absoluteTimerId) clearTimeout(absoluteTimerId);
  idleTimerId = null;
  absoluteTimerId = null;
}

function stopActivityBinding() {
  if (activityBound && canUseWindow() && window.__algoControlAuthActivity) {
    const handler = window.__algoControlAuthActivity;
    ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, handler));
    delete window.__algoControlAuthActivity;
  }
  activityBound = false;
}

function scheduleTimers(session) {
  clearTimers();
  if (!session) return;
  const policy = authService.getSessionPolicy();
  const now = Date.now();
  const idleIn = Math.max(0, policy.idleTimeoutMs);
  const absoluteIn = Math.max(0, Date.parse(session.expiresAt) - now);
  idleTimerId = setTimeout(() => {
    useAuthStore.getState().expireSession('idle');
  }, idleIn);
  absoluteTimerId = setTimeout(() => {
    useAuthStore.getState().expireSession('absolute');
  }, absoluteIn);
}

/**
 * Dedicated authentication state layer — fully separate from the trading Zustand store.
 * No password, MFA code or session token is ever written to localStorage.
 */
export const useAuthStore = create((set, get) => ({
  status: AUTH_STATUS.UNAUTHENTICATED,
  isBootstrapping: true,
  user: null,
  session: null,
  mfaChallenge: null,
  error: null,
  lastActivityAt: null,
  expiredReason: null, // 'idle' | 'absolute' | 'simulated' | 'logout' | null

  bootstrap: () => {
    if (bootstrapPromise) return bootstrapPromise;
    bootstrapPromise = (async () => {
      let res = { ok: false };
      try {
        res = await authService.restoreSession();
      } catch {
        res = { ok: false };
      }
      if (res.ok && res.session) {
        set({
          status: AUTH_STATUS.AUTHENTICATED,
          user: res.user,
          session: res.session,
          isBootstrapping: false,
          expiredReason: null,
          lastActivityAt: Date.now(),
        });
        get().startSessionWatch();
      } else {
        set({ status: AUTH_STATUS.UNAUTHENTICATED, user: null, session: null, isBootstrapping: false });
      }
    })();
    return bootstrapPromise;
  },

  login: async ({ email, password }) => {
    set({ status: AUTH_STATUS.AUTHENTICATING, error: null, expiredReason: null });
    const res = await authService.login({ email, password });
    if (!res.ok) {
      set({ status: AUTH_STATUS.UNAUTHENTICATED, error: { code: res.code, message: res.message } });
      return res;
    }
    if (res.stage === 'mfa_required') {
      set({ status: AUTH_STATUS.MFA_REQUIRED, mfaChallenge: res.challenge, user: res.user });
      return res;
    }
    set({
      status: AUTH_STATUS.AUTHENTICATED,
      session: res.session,
      user: res.user,
      mfaChallenge: null,
      lastActivityAt: Date.now(),
    });
    get().startSessionWatch();
    return res;
  },

  verifyMfa: async (code) => {
    const challenge = get().mfaChallenge;
    if (!challenge) {
      return { ok: false, code: 'NO_CHALLENGE', message: 'No verification is pending. Sign in again.' };
    }
    const res = await authService.verifyMfa({ challengeId: challenge.id, code });
    if (!res.ok) {
      set({
        error: { code: res.code, message: res.message },
        mfaChallenge: {
          ...challenge,
          attemptsRemaining: res.attemptsRemaining ?? challenge.attemptsRemaining,
          expired: res.code === 'CHALLENGE_EXPIRED' || res.attemptsRemaining === 0,
        },
      });
      return res;
    }
    set({
      status: AUTH_STATUS.AUTHENTICATED,
      session: res.session,
      user: res.user,
      mfaChallenge: null,
      error: null,
      lastActivityAt: Date.now(),
    });
    get().startSessionWatch();
    return res;
  },

  verifyRecoveryCode: async (code) => {
    const challenge = get().mfaChallenge;
    if (!challenge) {
      return { ok: false, code: 'NO_CHALLENGE', message: 'No verification is pending. Sign in again.' };
    }
    const res = await authService.verifyRecoveryCode({ challengeId: challenge.id, code });
    if (!res.ok) {
      set({
        error: { code: res.code, message: res.message },
        mfaChallenge: { ...challenge, expired: res.code === 'CHALLENGE_EXPIRED' },
      });
      return res;
    }
    set({
      status: AUTH_STATUS.AUTHENTICATED,
      session: res.session,
      user: res.user,
      mfaChallenge: null,
      error: null,
      lastActivityAt: Date.now(),
    });
    get().startSessionWatch();
    return res;
  },

  resendMfa: async () => {
    const challenge = get().mfaChallenge;
    if (!challenge) return { ok: false, code: 'NO_CHALLENGE' };
    const res = await authService.resendMfa({ challengeId: challenge.id });
    if (res.ok) set({ mfaChallenge: res.challenge, error: null });
    else set({ error: { code: res.code, message: res.message } });
    return res;
  },

  cancelMfa: () => {
    const challenge = get().mfaChallenge;
    if (challenge) authService.cancelChallenge({ challengeId: challenge.id });
    set({ status: AUTH_STATUS.UNAUTHENTICATED, mfaChallenge: null, user: null, error: null });
  },

  requestPasswordReset: (email) => authService.requestPasswordReset({ email }),
  validateResetToken: (token) => authService.validateResetToken({ token }),
  resetPassword: ({ token, newPassword }) => authService.resetPassword({ token, newPassword }),

  logout: async ({ reason = 'logout' } = {}) => {
    const { session } = get();
    clearTimers();
    stopActivityBinding();
    set({ status: AUTH_STATUS.LOGGING_OUT });
    if (session) {
      try {
        await authService.logout({ sessionId: session.id });
      } catch {
        /* proceed with local sign-out regardless */
      }
    }
    set({
      status: AUTH_STATUS.UNAUTHENTICATED,
      session: null,
      user: null,
      mfaChallenge: null,
      error: null,
      expiredReason: reason,
    });
    return { ok: true };
  },

  /**
   * Session expiry simulation / enforcement. Deliberately performs NO trading action:
   * the Kill Switch is never triggered by expiry or logout.
   */
  expireSession: async (reason = 'simulated') => {
    const { session, status } = get();
    if (status !== AUTH_STATUS.AUTHENTICATED) return { ok: false };
    clearTimers();
    stopActivityBinding();
    if (session) {
      try {
        await authService.expireSession({ sessionId: session.id, reason });
      } catch {
        /* local expiry proceeds regardless */
      }
    }
    set({
      status: AUTH_STATUS.SESSION_EXPIRED,
      session: null,
      user: null,
      mfaChallenge: null,
      error: null,
      expiredReason: reason,
    });
    return { ok: true };
  },

  clearError: () => set({ error: null }),

  startSessionWatch: () => {
    const { status, session } = get();
    if (status !== AUTH_STATUS.AUTHENTICATED || !session) return;
    scheduleTimers(session);
    if (!activityBound && canUseWindow()) {
      activityBound = true;
      const handler = () => useAuthStore.getState().touch();
      window.__algoControlAuthActivity = handler;
      ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, handler, { passive: true }));
    }
  },

  stopSessionWatch: () => {
    clearTimers();
    stopActivityBinding();
  },

  touch: () => {
    const { status, session } = get();
    if (status !== AUTH_STATUS.AUTHENTICATED || !session) return;
    const now = Date.now();
    if (now - lastTouchWallMs < SESSION_POLICY.activityThrottleMs) return;
    lastTouchWallMs = now;
    set({ lastActivityAt: now });
    scheduleTimers(session);
    authService.touchSession({ sessionId: session.id }).catch(() => {});
  },
}));
