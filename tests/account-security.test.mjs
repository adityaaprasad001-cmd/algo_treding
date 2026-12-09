// Unit tests — account-security service contract, mock behaviour, store, and the "no secrets persisted" rule.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, loadFresh, installBrowserGlobals, signIn, closeServer } from './helpers/viteTestHelper.mjs';

installBrowserGlobals();

let mods;
before(async () => {
  mods = await loadModules({
    constants: '/src/modules/account-security/constants/securityConstants.js',
    securityService: '/src/modules/account-security/services/securityService.js',
    mockAuth: '/src/modules/auth/services/mockAuthService.js',
    securityStore: '/src/modules/account-security/store/useSecurityStore.js',
    authStore: '/src/modules/auth/store/useAuthStore.js',
    tradingStore: '/src/store/useTradingStore.js',
    navigation: '/src/constants/navigation.js',
  });
});
after(async () => { await closeServer(); });
const m = () => mods;

test('SEC service exposes the security-settings contract backed by the mock', () => {
  const svc = m().securityService.securityService;
  for (const name of ['getSecurityOverview', 'changePassword', 'beginMfaSetup', 'confirmMfaSetup', 'disableMfa', 'regenerateRecoveryCodes', 'revealRecoveryCodes', 'revokeSession', 'revokeOtherSessions', 'getActivityTimeline', 'simulateSessionExpiry', 'logout']) {
    assert.equal(typeof svc[name], 'function', `missing ${name}`);
  }
});

test('SEC overview: sessions, MFA state, last login, password timestamp, activity — consistent shapes', async () => {
  const fresh = (await loadFresh('/src/modules/auth/services/mockAuthService.js')).mockAuthService;
  const { mockSecurityService } = await loadFresh('/src/modules/account-security/services/mockSecurityService.js');
  // The security mock composes the shared mock auth service; sign in on the shared instance instead.
  const sid = await signIn(m().mockAuth.mockAuthService);
  const res = await m().securityService.securityService.getSecurityOverview({ sessionId: sid });
  assert.equal(res.ok, true);
  const ov = res.overview;
  assert.ok(Array.isArray(ov.sessions) && ov.sessions.length >= 2);
  assert.equal(ov.sessions.filter((s) => s.isCurrent).length, 1);
  for (const s of ov.sessions) for (const k of ['id', 'deviceLabel', 'browser', 'os', 'deviceType', 'location', 'ip', 'issuedAt', 'lastActiveAt']) assert.ok(k in s, `session has ${k}`);
  assert.equal(typeof ov.mfaEnabled, 'boolean');
  assert.equal(ov.recoveryCodesTotal, m().constants.RECOVERY_CODE_COUNT);
  assert.ok(ov.recoveryCodesRemaining >= 0 && ov.recoveryCodesRemaining <= ov.recoveryCodesTotal);
  assert.ok(Date.parse(ov.lastLoginAt), 'last login present');
  assert.ok(typeof ov.lastLoginDevice === 'string');
  assert.ok(ov.previousLogin && Date.parse(ov.previousLogin.at));
  assert.ok(Date.parse(ov.passwordUpdatedAt));
  assert.ok(Array.isArray(ov.activity) && ov.activity.length >= 3);
  for (const e of ov.activity) assert.ok(e.id && e.at && e.label && e.tone, 'activity event shape');
  // Never leak secrets through the overview
  const dump = JSON.stringify(ov);
  assert.ok(!dump.includes('AlgoControl#2026') && !dump.includes('482913') && !dump.includes('JBSWY3DPEHPK3PXP'), 'no password / MFA code / secret in overview');
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

test('SEC change password: wrong current, weak new, success updates timestamp + logs activity', async () => {
  const sid = await signIn(m().mockAuth.mockAuthService);
  const svc = m().securityService.securityService;
  const wrong = await svc.changePassword({ sessionId: sid, currentPassword: 'wrong', newPassword: 'An0ther!Pass#2026' });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.code, 'INVALID_CURRENT_PASSWORD');
  const weak = await svc.changePassword({ sessionId: sid, currentPassword: 'AlgoControl#2026', newPassword: 'short' });
  assert.equal(weak.code, 'WEAK_PASSWORD');
  const before = m().mockAuth.mockAuthService.getPasswordUpdatedAt();
  const ok = await svc.changePassword({ sessionId: sid, currentPassword: 'AlgoControl#2026', newPassword: 'An0ther!Pass#2026' });
  assert.equal(ok.ok, true);
  assert.ok(ok.overview, 'success returns a refreshed overview');
  assert.ok(Date.parse(m().mockAuth.mockAuthService.getPasswordUpdatedAt()) >= Date.parse(before));
  const activity = m().mockAuth.mockAuthService.getSecurityActivity();
  assert.ok(activity.some((e) => e.type === 'password_failed'), 'failed attempt logged');
  assert.ok(activity[0].type === 'password' || activity.slice(0, 3).some((e) => e.type === 'password'), 'password update logged');
  // restore
  await svc.changePassword({ sessionId: sid, currentPassword: 'An0ther!Pass#2026', newPassword: 'AlgoControl#2026' });
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

test('SEC MFA: setup returns synthetic secret + demo code; wrong code rejected; enable issues 10 recovery codes; disable works', async () => {
  const sid = await signIn(m().mockAuth.mockAuthService);
  const svc = m().securityService.securityService;
  // demo account starts with MFA enabled — disable first
  assert.equal((await svc.getSecurityOverview({ sessionId: sid })).overview.mfaEnabled, true);
  await svc.disableMfa({ sessionId: sid });
  assert.equal((await svc.getSecurityOverview({ sessionId: sid })).overview.mfaEnabled, false);

  const setup = await svc.beginMfaSetup({ sessionId: sid });
  assert.equal(setup.ok, true);
  assert.equal(setup.setup.secret, m().constants.DEMO_MFA_SECRET);
  assert.equal(setup.setup.demoCode, m().constants.DEMO_MFA_CODE);
  assert.match(setup.setup.otpauthUrl, /^otpauth:\/\/totp\//);

  const bad = await svc.confirmMfaSetup({ sessionId: sid, code: '000000' });
  assert.equal(bad.ok, false);
  assert.equal(bad.code, 'INVALID_CODE');
  assert.equal((await svc.getSecurityOverview({ sessionId: sid })).overview.mfaEnabled, false, 'MFA stays disabled after a wrong code');

  const good = await svc.confirmMfaSetup({ sessionId: sid, code: m().constants.DEMO_MFA_CODE });
  assert.equal(good.ok, true);
  assert.equal(good.recoveryCodes.length, 10);
  assert.ok(good.recoveryCodes.every((c) => /^AC-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(c.code) && c.used === false), 'codes follow the demo AC-XXXXX-XXXXX format');
  assert.equal(good.overview.mfaEnabled, true);
  assert.equal(good.overview.recoveryCodesRemaining, 10);

  // regenerating invalidates previous codes (new set, all unused)
  const regen = await svc.regenerateRecoveryCodes({ sessionId: sid });
  assert.equal(regen.ok, true);
  assert.equal(regen.overview.recoveryCodesRemaining, 10);
  assert.ok(!regen.recoveryCodes.some((c) => good.recoveryCodes.some((g) => g.code === c.code)), 'new codes differ from the previous set');
  const reveal = await svc.revealRecoveryCodes({ sessionId: sid });
  assert.equal(reveal.ok, true);
  assert.equal(reveal.recoveryCodes.length, 10);

  const activity = m().mockAuth.mockAuthService.getSecurityActivity();
  for (const t of ['mfa_disabled', 'mfa_failed', 'mfa_enabled', 'recovery_regenerated']) assert.ok(activity.some((e) => e.type === t), `activity has ${t}`);
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

test('SEC sessions: revoke one / revoke others through the security service; last-login unaffected', async () => {
  const sid = await signIn(m().mockAuth.mockAuthService);
  const svc = m().securityService.securityService;
  const before = (await svc.getSecurityOverview({ sessionId: sid })).overview.sessions;
  const other = before.find((s) => !s.isCurrent);
  const rev = await svc.revokeSession({ sessionId: sid, targetSessionId: other.id });
  assert.equal(rev.ok, true);
  assert.equal(rev.overview.sessions.find((s) => s.id === other.id), undefined);
  const bad = await svc.revokeSession({ sessionId: sid, targetSessionId: 'SES-NOPE' });
  assert.equal(bad.ok, false);
  const others = await svc.revokeOtherSessions({ sessionId: sid });
  assert.equal(others.ok, true);
  assert.equal(others.overview.sessions.length, 1);
  assert.equal(others.overview.sessions[0].isCurrent, true);
  const tl = await svc.getActivityTimeline();
  assert.ok(tl.activity.some((e) => e.type === 'session_revoked'));
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

test('SEC-08/09 no password, MFA secret, demo code or recovery code is ever written to browser storage', async () => {
  const sid = await signIn(m().mockAuth.mockAuthService);
  const svc = m().securityService.securityService;
  await svc.changePassword({ sessionId: sid, currentPassword: 'AlgoControl#2026', newPassword: 'An0ther!Pass#2026' });
  await svc.changePassword({ sessionId: sid, currentPassword: 'An0ther!Pass#2026', newPassword: 'AlgoControl#2026' });
  await svc.disableMfa({ sessionId: sid });
  await svc.confirmMfaSetup({ sessionId: sid, code: '482913' });
  await svc.regenerateRecoveryCodes({ sessionId: sid });
  await svc.revealRecoveryCodes({ sessionId: sid });
  const dump = JSON.stringify({ local: { ...globalThis.localStorage }, session: { ...globalThis.sessionStorage } });
  assert.deepEqual(Object.keys(globalThis.localStorage), [], 'localStorage stays empty');
  assert.ok(!dump.includes('AlgoControl#2026') && !dump.includes('An0ther') && !dump.includes('482913') && !dump.includes('JBSWY3DPEHPK3PXP'), 'no secrets');
  assert.ok(!/AC-[A-Z0-9]{5}-[A-Z0-9]{5}/.test(dump), 'no recovery codes persisted');
  // The only sessionStorage entry is the non-secret mock session marker
  const keys = Object.keys(globalThis.sessionStorage);
  assert.deepEqual(keys, ['algocontrol.auth.mockSession']);
  const marker = JSON.parse(globalThis.sessionStorage.getItem('algocontrol.auth.mockSession'));
  assert.deepEqual(Object.keys(marker).sort(), ['dev', 'email', 'exp', 'iat', 'idleExp', 'lat', 'sid', 'uid', 'v']);
  await m().mockAuth.mockAuthService.logout({ sessionId: sid });
});

test('SEC store: loadOverview, changePassword, MFA setup flow, recovery codes, revoke, expiry — never touches the trading store', async () => {
  const store = m().securityStore.useSecurityStore;
  const auth = m().authStore.useAuthStore;
  const trading = m().tradingStore.useTradingStore;
  const ksBannerBefore = trading.getState().killSwitchBanner;
  const killDialogBefore = trading.getState().killDialogOpen;

  // Establish a real store session (status authenticated) so sessionId is available
  await auth.getState().logout({ reason: 'logout' });
  m().mockAuth.mockAuthService.setMfaEnabled(true); // deterministic: MFA stage will be required
  await auth.getState().login({ email: 'owner@algocontrol.demo', password: 'AlgoControl#2026' });
  await new Promise((r) => setTimeout(r, 900));
  assert.equal(auth.getState().status, 'mfa_required');
  await auth.getState().verifyMfa('482913');
  assert.equal(auth.getState().status, 'authenticated');
  const sid = auth.getState().session.id;

  const loaded = await store.getState().loadOverview({ sessionId: sid });
  assert.equal(loaded.ok, true);
  assert.ok(store.getState().overview);
  assert.equal(store.getState().loading, false);

  const pw = await store.getState().changePassword({ sessionId: sid, currentPassword: 'AlgoControl#2026', newPassword: 'An0ther!Pass#2026' });
  assert.equal(pw.ok, true);
  assert.ok(store.getState().overview.passwordUpdatedAt);
  await store.getState().changePassword({ sessionId: sid, currentPassword: 'An0ther!Pass#2026', newPassword: 'AlgoControl#2026' });

  await store.getState().disableMfa({ sessionId: sid });
  assert.equal(store.getState().overview.mfaEnabled, false);
  const setup = await store.getState().beginMfaSetup({ sessionId: sid });
  assert.equal(setup.ok, true);
  assert.ok(store.getState().mfaSetup?.secret);
  const bad = await store.getState().confirmMfaSetup({ sessionId: sid, code: '000000' });
  assert.equal(bad.ok, false);
  assert.equal(store.getState().overview.mfaEnabled, false);
  const good = await store.getState().confirmMfaSetup({ sessionId: sid, code: '482913' });
  assert.equal(good.ok, true);
  assert.equal(store.getState().mfaSetup, null, 'setup state cleared after success');
  assert.equal(store.getState().recoveryCodes.length, 10);
  assert.equal(store.getState().overview.mfaEnabled, true);
  store.getState().clearRecoveryCodes();
  assert.equal(store.getState().recoveryCodes, null);
  const reveal = await store.getState().revealRecoveryCodes({ sessionId: sid });
  assert.equal(reveal.ok, true);
  assert.equal(store.getState().recoveryCodes.length, 10);

  const before = store.getState().overview.sessions;
  const other = before.find((s) => !s.isCurrent);
  if (other) {
    await store.getState().revokeSession({ sessionId: sid, targetSessionId: other.id });
    assert.equal(store.getState().overview.sessions.find((s) => s.id === other.id), undefined);
  }
  await store.getState().revokeOtherSessions({ sessionId: sid });
  assert.equal(store.getState().overview.sessions.length, 1, 'only the current session remains');
  assert.equal(store.getState().overview.sessions[0].isCurrent, true);

  const exp = await store.getState().simulateSessionExpiry({ sessionId: sid });
  assert.equal(exp.ok, true);
  // The auth store must drive the UI transition; the security service only ends the mock session.
  await auth.getState().expireSession('simulated');
  assert.equal(auth.getState().status, 'session_expired');

  assert.equal(trading.getState().killSwitchBanner, ksBannerBefore, 'Kill Switch banner untouched');
  assert.equal(trading.getState().killDialogOpen, killDialogBefore, 'Kill Switch dialog untouched');
  auth.getState().stopSessionWatch();
  store.getState().simulateSessionExpiry({ sessionId: sid }).catch(() => {});
});

test('INT navigation: ACCOUNT_NAVIGATION is additive and PRIMARY_NAVIGATION (trading) is unchanged', () => {
  const nav = m().navigation;
  assert.equal(nav.PRIMARY_NAVIGATION.length, 7);
  assert.deepEqual(nav.PRIMARY_NAVIGATION.map((i) => i.path), ['/', '/strategies', '/positions-orders', '/trade-log', '/performance', '/risk', '/logs']);
  assert.deepEqual(nav.ACCOUNT_NAVIGATION.map((i) => i.path), ['/kyc', '/settings/security']);
  for (const item of nav.ACCOUNT_NAVIGATION) {
    assert.ok(item.id && item.label && item.shortLabel && item.icon && (typeof item.icon === 'function' || typeof item.icon === 'object'), 'nav item has an icon component');
    assert.ok(!item.path.startsWith('/login'), 'account nav never links to public auth routes');
  }
  assert.ok(!JSON.stringify(nav.PRIMARY_NAVIGATION).includes('kyc'), 'trading nav untouched by account items');
});
