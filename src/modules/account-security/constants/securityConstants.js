/** Account-security constants (module AUTH-001 §10). All values synthetic — demo only. */
export const MFA_STATUS = Object.freeze({
  ENABLED: 'ENABLED',
  DISABLED: 'DISABLED',
});

/** Synthetic authenticator values for the MFA setup demo (no real TOTP verification). */
export const DEMO_MFA_SECRET = 'JBSWY3DPEHPK3PXPDEMO';
export const DEMO_MFA_CODE = '482913';
export const DEMO_MFA_ISSUER = 'AlgoControl';
export const DEMO_MFA_ACCOUNT = 'owner@algocontrol.demo';

export const RECOVERY_CODE_COUNT = 10;

export const SECURITY_ACTIVITY_META = Object.freeze({
  login: { label: 'Signed in', tone: 'success' },
  login_failed: { label: 'Failed sign-in attempt', tone: 'danger' },
  logout: { label: 'Signed out', tone: 'neutral' },
  mfa_failed: { label: 'Incorrect verification code', tone: 'warning' },
  mfa_enabled: { label: 'Two-step verification enabled', tone: 'success' },
  mfa_disabled: { label: 'Two-step verification disabled', tone: 'warning' },
  recovery_code: { label: 'Recovery code used', tone: 'warning' },
  recovery_failed: { label: 'Invalid recovery code', tone: 'warning' },
  recovery_regenerated: { label: 'Recovery codes regenerated', tone: 'info' },
  password: { label: 'Password updated', tone: 'info' },
  password_failed: { label: 'Password change rejected', tone: 'warning' },
  password_reset: { label: 'Password reset', tone: 'info' },
  password_reset_requested: { label: 'Password reset requested', tone: 'info' },
  session_revoked: { label: 'Session revoked', tone: 'warning' },
  session_expired: { label: 'Session expired', tone: 'warning' },
});
