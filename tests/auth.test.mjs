// Unit tests — authentication utilities, mock auth service, auth store (AUTH-01..AUTH-10 building blocks).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, loadFresh, installBrowserGlobals, signIn, closeServer } from './helpers/viteTestHelper.mjs';

installBrowserGlobals();

let mods;
before(async () => {
  mods = await loadModules({
    validation: '/src/modules/auth/utils/authValidation.js',
    strength: '/src/modules/auth/utils/passwordStrength.js',
    constants: '/src/modules/auth/constants/authConstants.js',
    authService: '/src/modules/auth/services/authService.js',
    mockAuth: '/src/modules/auth/services/mockAuthService.js',
    authStore: '/src/modules/auth/store/useAuthStore.js',
    passwordPolicy: '/src/modules/auth/utils/passwordStrength.js',
  });
});
after(async () => { await closeServer(); });

// Resolved in `before()`; `m()` gives typed access inside each test.
const m = () => mods;

// ---------------------------------------------------------------- validation
test('AUTH-01 email validation accepts valid addresses and rejects malformed ones', () => {
  assert.equal(m().validation.isValidEmail('owner@algocontrol.demo'), true);
  assert.equal(m().validation.isValidEmail('  a.b@co.in '), true);
  assert.equal(m().validation.isValidEmail('not-an-email'), false);
  assert.equal(m().validation.isValidEmail('a@b'), false);
  assert.equal(m().validation.isValidEmail(''), false);
  assert.equal(m().validation.isValidEmail(null), false);
});

test('AUTH-01 login form requires both fields and flags invalid email', () => {
  const empty = m().validation.validateLoginForm({ email: '', password: '' });
  assert.deepEqual(Object.keys(empty).sort(), ['email', 'password']);
  const bad = m().validation.validateLoginForm({ email: 'nope', password: 'x' });
  assert.equal(bad.email, 'Enter a valid email address.');
  assert.equal(bad.password, undefined);
  assert.deepEqual(m().validation.validateLoginForm({ email: 'a@b.co', password: 'secret' }), {});
});

test('AUTH-04 password policy: min 10 chars and 3 of 4 character classes', () => {
  assert.equal(m().strength.evaluatePasswordStrength('Sh0rt!1x').isAcceptable, false, 'too short');
  assert.equal(m().strength.evaluatePasswordStrength('alllowercaseonly').isAcceptable, false, 'one class only');
  assert.equal(m().strength.evaluatePasswordStrength('LowerUpper12').isAcceptable, true, '3 classes');
  assert.equal(m().strength.evaluatePasswordStrength('Str0ng!Password#2026').isAcceptable, true, '4 classes');
  assert.equal(m().constants.PASSWORD_POLICY.minLength, 10);
});

test('AUTH-04 new password pair: required, policy, mismatch, confirm required', () => {
  let r = m().validation.validateNewPasswordPair({ password: '', confirmPassword: '' });
  assert.equal(r.errors.password, 'New password is required.');
  assert.equal(r.errors.confirmPassword, 'Confirm your password.');
  r = m().validation.validateNewPasswordPair({ password: 'Str0ng!Password#2026', confirmPassword: 'Different!Password#2026' });
  assert.equal(r.errors.confirmPassword, 'Passwords do not match.');
  r = m().validation.validateNewPasswordPair({ password: 'Str0ng!Password#2026', confirmPassword: 'Str0ng!Password#2026' });
  assert.deepEqual(r.errors, {});
  assert.equal(r.strength.isAcceptable, true);
});

test('AUTH-04 change password: current required and must differ from new', () => {
  const r = m().validation.validateChangePasswordForm({ currentPassword: '', newPassword: 'Str0ng!Password#2026', confirmPassword: 'Str0ng!Password#2026' });
  assert.equal(r.currentPassword, 'Enter your current password.');
  assert.deepEqual(Object.keys(r), ['currentPassword']);
  const same = m().validation.validateChangePasswordForm({ currentPassword: 'Str0ng!Password#2026', newPassword: 'Str0ng!Password#2026', confirmPassword: 'Str0ng!Password#2026' });
  assert.equal(same.newPassword, 'New password must differ from the current password.');
});

test('AUTH-02 returnTo sanitisation blocks open redirects and auth loops', () => {
  assert.equal(m().validation.sanitizeReturnTo('/positions-orders'), '/positions-orders');
  assert.equal(m().validation.sanitizeReturnTo('https://evil.example/'), '/');
  assert.equal(m().validation.sanitizeReturnTo('//evil.example'), '/');
  assert.equal(m().validation.sanitizeReturnTo('/\\evil'), '/');
  assert.equal(m().validation.sanitizeReturnTo('/login?x=1'), '/');
  assert.equal(m().validation.sanitizeReturnTo('/reset-password/tok'), '/');
  assert.equal(m().validation.sanitizeReturnTo(undefined), '/');
  assert.equal(m().validation.sanitizeReturnTo('/kyc/review'), '/kyc/review');
});

test('AUTH-01 email masking never exposes the full local part', () => {
  assert.equal(m().validation.maskEmail('owner@algocontrol.demo'), 'o•••@algocontrol.demo');
  assert.equal(m().validation.maskEmail('ab'), 'a•••');
  assert.equal(m().validation.maskEmail(''), '');
});

// ---------------------------------------------------------------- mock auth service
test('AUTH-01 authService boundary is backed by the mock service (swappable contract)', () => {
  assert.equal(m().authService.authService, m().mockAuth.mockAuthService);
  for (const name of ['login', 'verifyMfa', 'verifyRecoveryCode', 'resendMfa', 'cancelChallenge', 'requestPasswordReset', 'validateResetToken', 'resetPassword', 'changePassword', 'logout', 'expireSession', 'restoreSession', 'listSessions', 'revokeSession', 'revokeOtherSessions', 'getLastLogin', 'getSecurityActivity', 'getMfaState', 'setMfaEnabled', 'getRecoveryCodes', 'regenerateRecoveryCodes', 'getPasswordUpdatedAt']) {
    assert.equal(typeof m().authService.authService[name], 'function', `missing ${name}`);
  }
});

test('AUTH-01 login rejects unknown user and wrong password without leaking which', async () => {
  const a = await m().mockAuth.mockAuthService.login({ email: 'nobody@algocontrol.demo', password: 'AlgoControl#2026' });
  assert.equal(a.ok, false);
  const b = await m().mockAuth.mockAuthService.login({ email: 'owner@algocontrol.demo', password: 'wrong-password' });
  assert.equal(b.ok, false);
  assert.equal(a.code, b.code, 'same error code for unknown user vs wrong password');
  assert.equal(a.message, b.message);
});

test('AUTH-03 login with MFA enabled returns an mfa_required challenge with masked destination', async () => {
  m().mockAuth.mockAuthService.setMfaEnabled(true);
  const res = await m().mockAuth.mockAuthService.login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  assert.equal(res.ok, true);
  assert.equal(res.stage, 'mfa_required');
  assert.ok(res.challenge.id);
  assert.equal(res.challenge.attemptsRemaining, m().constants.MFA_CHALLENGE_POLICY.maxAttempts);
  assert.ok(!JSON.stringify(res).includes('482913'), 'demo code must not be in the challenge payload');
  assert.ok(!JSON.stringify(res).includes('AlgoControl#2026'), 'password must never be echoed');
  await m().mockAuth.mockAuthService.cancelChallenge({ challengeId: res.challenge.id });
});

test('AUTH-03 MFA verification: wrong code decrements attempts, right code authenticates', async () => {
  m().mockAuth.mockAuthService.setMfaEnabled(true);
  const first = await m().mockAuth.mockAuthService.login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  const wrong = await m().mockAuth.mockAuthService.verifyMfa({ challengeId: first.challenge.id, code: '000000' });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.code, 'INVALID_CODE');
  const right = await m().mockAuth.mockAuthService.verifyMfa({ challengeId: first.challenge.id, code: '482913' });
  assert.equal(right.ok, true);
  assert.ok(right.session.id);
  assert.equal(right.user.email, 'owner@algocontrol.demo');
  assert.ok(!('password' in right.user), 'public user must not include password');
  await m().mockAuth.mockAuthService.logout({ sessionId: right.session.id });
});

test('AUTH-03 MFA attempts are limited; the challenge locks after max attempts', async () => {
  m().mockAuth.mockAuthService.setMfaEnabled(true);
  const first = await m().mockAuth.mockAuthService.login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  let last;
  for (let i = 0; i < m().constants.MFA_CHALLENGE_POLICY.maxAttempts; i++) {
    last = await m().mockAuth.mockAuthService.verifyMfa({ challengeId: first.challenge.id, code: '000000' });
  }
  assert.equal(last.ok, false);
  const after = await m().mockAuth.mockAuthService.verifyMfa({ challengeId: first.challenge.id, code: '482913' });
  assert.equal(after.ok, false, 'locked challenge must reject even the right code');
});

test('AUTH-03 recovery code sign-in consumes a single-use code (case-insensitive)', async () => {
  m().mockAuth.mockAuthService.setMfaEnabled(true);
  const codes = m().mockAuth.mockAuthService.regenerateRecoveryCodes();
  const first = await m().mockAuth.mockAuthService.login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  const used = await m().mockAuth.mockAuthService.verifyRecoveryCode({ challengeId: first.challenge.id, code: codes[0].toLowerCase() });
  assert.equal(used.ok, true);
  const list = m().mockAuth.mockAuthService.getRecoveryCodes();
  assert.equal(list.find((c) => c.code === codes[0]).used, true);
  // Same code again must fail on a fresh challenge
  const second = await m().mockAuth.mockAuthService.login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  const reuse = await m().mockAuth.mockAuthService.verifyRecoveryCode({ challengeId: second.challenge.id, code: codes[0] });
  assert.equal(reuse.ok, false);
  await m().mockAuth.mockAuthService.logout({ sessionId: used.session.id });
});

test('AUTH-05 password reset: request -> demo token -> validate -> reset -> login with new password (fresh mock instance)', async () => {
  const fresh = (await loadFresh('/src/modules/auth/services/mockAuthService.js')).mockAuthService;
  const req = await fresh.requestPasswordReset({ email: 'owner@algocontrol.demo' });
  assert.equal(req.ok, true);
  assert.match(req.demoToken, /^RST-\d{4}$/);
  const unknown = await fresh.requestPasswordReset({ email: 'nobody@algocontrol.demo' });
  assert.equal(unknown.ok, true, 'unknown emails do not reveal account existence');
  assert.equal(unknown.demoToken ?? null, null, 'no token issued for unknown emails');

  const val = await fresh.validateResetToken({ token: req.demoToken });
  assert.equal(val.ok, true);
  assert.equal(val.valid, true);
  assert.equal(val.email, 'o•••@algocontrol.demo', 'email is masked in the token lookup response');
  const bad = await fresh.validateResetToken({ token: 'RST-0000' });
  assert.equal(bad.ok, false);
  assert.equal(bad.valid, false);
  assert.equal(bad.code, 'INVALID_TOKEN');

  const weak = await fresh.resetPassword({ token: req.demoToken, newPassword: 'short' });
  assert.equal(weak.ok, false);
  assert.equal(weak.code, 'WEAK_PASSWORD');
  const reset = await fresh.resetPassword({ token: req.demoToken, newPassword: 'BrandN3w!Pass#2026' });
  assert.equal(reset.ok, true);
  const reuseToken = await fresh.resetPassword({ token: req.demoToken, newPassword: 'An0ther!Pass#2026' });
  assert.equal(reuseToken.ok, false, 'reset tokens are single-use');

  fresh.setMfaEnabled(false);
  const loginOld = await fresh.login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  assert.equal(loginOld.ok, false, 'old password no longer works');
  const loginNew = await fresh.login({ email: 'owner@algocontrol.demo', password: 'BrandN3w!Pass#2026' });
  assert.equal(loginNew.ok, true, 'new password works');
  assert.equal(loginNew.stage, 'authenticated');
  await fresh.logout({ sessionId: loginNew.session.id });
});

test('AUTH-06 change password requires current password, enforces policy, updates timestamp', async () => {
  const sid = await signIn(m().mockAuth.mockAuthService);
  const wrong = await m().mockAuth.mockAuthService.changePassword({ sessionId: sid, currentPassword: 'nope', newPassword: 'An0ther!Pass#2026' });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.code, 'INVALID_CURRENT_PASSWORD');
  const weak = await m().mockAuth.mockAuthService.changePassword({ sessionId: sid, currentPassword: 'AlgoControl#2026', newPassword: 'short' });
  assert.equal(weak.code, 'WEAK_PASSWORD');
  const ok = await m().mockAuth.mockAuthService.changePassword({ sessionId: sid, currentPassword: 'AlgoControl#2026', newPassword: 'AlgoControl#2026x' });
  assert.equal(ok.ok, true);
  assert.ok(m().mockAuth.mockAuthService.getPasswordUpdatedAt());
  const back = await m().mockAuth.mockAuthService.changePassword({ sessionId: sid, currentPassword: 'AlgoControl#2026x', newPassword: 'AlgoControl#2026' });
  assert.equal(back.ok, true, 'restored canonical demo password');
  const missing = await m().mockAuth.mockAuthService.changePassword({ sessionId: 'SES-NOPE', currentPassword: 'x', newPassword: 'AlgoControl#2026x' });
  assert.equal(missing.code, 'SESSION_NOT_FOUND');
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

test('AUTH-07 sessions: list marks current; revoke removes one; revokeOthers keeps current', async () => {
  const sid = await signIn(m().mockAuth.mockAuthService);
  const before = m().mockAuth.mockAuthService.listSessions({ sessionId: sid });
  assert.ok(before.length >= 2);
  assert.equal(before.filter((s) => s.isCurrent).length, 1);
  const other = before.find((s) => !s.isCurrent);
  const rev = await m().mockAuth.mockAuthService.revokeSession({ sessionId: sid, targetSessionId: other.id });
  assert.equal(rev.ok, true);
  const mid = m().mockAuth.mockAuthService.listSessions({ sessionId: sid });
  assert.equal(mid.find((s) => s.id === other.id), undefined);
  const others = await m().mockAuth.mockAuthService.revokeOtherSessions({ sessionId: sid });
  assert.equal(others.ok, true);
  const after = m().mockAuth.mockAuthService.listSessions({ sessionId: sid });
  assert.equal(after.length, 1);
  assert.equal(after[0].isCurrent, true);
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

test('AUTH-07 security activity records sign-in, failed sign-in, password and session events', async () => {
  const sid = await signIn(m().mockAuth.mockAuthService);
  const act = m().mockAuth.mockAuthService.getSecurityActivity();
  const types = new Set(act.map((e) => e.type));
  for (const t of ['login', 'login_failed', 'password', 'recovery_code', 'session_revoked', 'logout']) assert.ok(types.has(t), `activity has ${t}`);
  for (const e of act) assert.ok(e.id && e.at && e.label && e.tone, 'activity events carry id/at/label/tone');
  const last = m().mockAuth.mockAuthService.getLastLogin();
  assert.ok(last.lastLoginAt, 'last login recorded');
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

test('AUTH-08 session marker in sessionStorage contains no secrets; expiry and logout clear it', async () => {
  const sid = await signIn(m().mockAuth.mockAuthService);
  const raw = globalThis.window.sessionStorage.getItem(m().constants.SESSION_STORAGE_KEY);
  assert.ok(raw, 'marker persisted for reload restore');
  const marker = JSON.parse(raw);
  assert.deepEqual(Object.keys(marker).sort(), ['dev', 'email', 'exp', 'iat', 'idleExp', 'lat', 'sid', 'uid', 'v']);
  assert.ok(!raw.includes('482913') && !raw.includes('AlgoControl') && !raw.includes('password'), 'marker has no password / MFA secret');
  const restored = await m().mockAuth.mockAuthService.restoreSession();
  assert.equal(restored.ok, true);
  assert.equal(restored.session.id, sid);
  await m().mockAuth.mockAuthService.expireSession({ sessionId: sid, reason: 'idle' });
  assert.equal(globalThis.window.sessionStorage.getItem(m().constants.SESSION_STORAGE_KEY), null);
  assert.equal((await m().mockAuth.mockAuthService.restoreSession()).ok, false);

  const sid2 = await signIn(m().mockAuth.mockAuthService);
  assert.ok(globalThis.window.sessionStorage.getItem(m().constants.SESSION_STORAGE_KEY));
  await m().mockAuth.mockAuthService.logout({ sessionId: sid2 });
  assert.equal(globalThis.window.sessionStorage.getItem(m().constants.SESSION_STORAGE_KEY), null, 'logout clears the marker');
  assert.equal((await m().mockAuth.mockAuthService.restoreSession()).ok, false, 'no resurrection after logout');
  // logout with an already-gone session id still clears a marker for that id
  const sid3 = await signIn(m().mockAuth.mockAuthService);
  await m().mockAuth.mockAuthService.expireSession({ sessionId: sid3, reason: 'absolute' });
  await m().mockAuth.mockAuthService.logout({ sessionId: sid3 });
  assert.equal(globalThis.window.sessionStorage.getItem(m().constants.SESSION_STORAGE_KEY), null);
});

test('AUTH-08 an expired marker (idle or absolute) is rejected and removed on restore', async () => {
  const key = m().constants.SESSION_STORAGE_KEY;
  const sid = await signIn(m().mockAuth.mockAuthService);
  const marker = JSON.parse(globalThis.window.sessionStorage.getItem(key));
  marker.idleExp = new Date(Date.now() - 1000).toISOString();
  globalThis.window.sessionStorage.setItem(key, JSON.stringify(marker));
  const res = await m().mockAuth.mockAuthService.restoreSession();
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'EXPIRED');
  assert.equal(globalThis.window.sessionStorage.getItem(key), null);
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

// ---------------------------------------------------------------- auth store
test('AUTH-09 auth store transitions unauthenticated -> authenticating -> mfa_required -> authenticated; logout and expiry never touch trading', async () => {
  const store = m().authStore.useAuthStore;
  store.getState().logout({ reason: 'logout' });
  await new Promise((r) => setTimeout(r, 350));
  assert.equal(store.getState().status, 'unauthenticated');

  store.getState().login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  assert.equal(store.getState().status, 'authenticating');
  await new Promise((r) => setTimeout(r, 900));
  assert.equal(store.getState().status, 'mfa_required');
  assert.ok(store.getState().mfaChallenge?.id);

  await store.getState().verifyMfa('482913');
  assert.equal(store.getState().status, 'authenticated');
  assert.ok(store.getState().session?.id);
  assert.equal(store.getState().user?.email, 'owner@algocontrol.demo');

  // No trading-store interaction: import the trading store and ensure kill switch is untouched
  const trading = await loadModules({ t: '/src/store/useTradingStore.js' });
  const ksBefore = trading.t.useTradingStore.getState().killSwitchBanner;
  assert.equal(ksBefore, null, 'precondition: Kill Switch not executed');
  await store.getState().logout({ reason: 'logout' });
  assert.equal(store.getState().status, 'unauthenticated');
  assert.equal(store.getState().expiredReason, 'logout');
  assert.equal(trading.t.useTradingStore.getState().killSwitchBanner, null, 'logout must not execute Kill Switch');
  assert.equal(trading.t.useTradingStore.getState().killDialogOpen, false, 'logout must not open the Kill Switch dialog');

  store.getState().login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  await new Promise((r) => setTimeout(r, 900));
  await store.getState().verifyMfa('482913');
  assert.equal(store.getState().status, 'authenticated');
  await store.getState().expireSession('idle');
  assert.equal(store.getState().status, 'session_expired');
  assert.equal(store.getState().expiredReason, 'idle');
  assert.equal(trading.t.useTradingStore.getState().killSwitchBanner, null, 'session expiry must not execute Kill Switch');
  assert.equal(trading.t.useTradingStore.getState().killDialogOpen, false, 'session expiry must not open the Kill Switch dialog');
  const toasts = trading.t.useTradingStore.getState().toasts;
  assert.ok(!toasts.some((t) => /kill switch/i.test(`${t.title || ''} ${t.message || ''}`)), 'no kill-switch toast from auth lifecycle');
});

test('AUTH-09 store: wrong MFA code keeps mfa_required and surfaces an error; cancel returns to unauthenticated', async () => {
  const store = m().authStore.useAuthStore;
  await store.getState().logout({ reason: 'logout' });
  store.getState().login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  await new Promise((r) => setTimeout(r, 900));
  const res = await store.getState().verifyMfa('000000');
  assert.equal(res.ok, false);
  assert.equal(store.getState().status, 'mfa_required');
  assert.ok(store.getState().error);
  await store.getState().cancelMfa();
  assert.equal(store.getState().status, 'unauthenticated');
});
