import { evaluatePasswordStrength } from './passwordStrength';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value) {
  return EMAIL_RE.test(String(value || '').trim());
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  if (!String(email || '').trim()) errors.email = 'Enter your email address.';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address.';
  if (!String(password || '')) errors.password = 'Enter your password.';
  return errors;
}

export function validateForgotPasswordForm({ email }) {
  const errors = {};
  if (!String(email || '').trim()) errors.email = 'Enter your email address.';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address.';
  return errors;
}

export function validateNewPasswordPair({ password, confirmPassword, passwordLabel = 'New password' }) {
  const errors = {};
  const strength = evaluatePasswordStrength(password);
  if (!String(password || '')) errors.password = `${passwordLabel} is required.`;
  else if (!strength.isAcceptable) {
    errors.password = `Use at least 10 characters with 3 of: uppercase, lowercase, number, symbol.`;
  }
  if (!String(confirmPassword || '')) errors.confirmPassword = 'Confirm your password.';
  else if (String(password) !== String(confirmPassword)) errors.confirmPassword = 'Passwords do not match.';
  return { errors, strength };
}

export function validateResetPasswordForm({ password, confirmPassword }) {
  return validateNewPasswordPair({ password, confirmPassword }).errors;
}

export function validateChangePasswordForm({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};
  if (!String(currentPassword || '')) errors.currentPassword = 'Enter your current password.';
  const { errors: pairErrors } = validateNewPasswordPair({ password: newPassword, confirmPassword });
  Object.assign(errors, pairErrors);
  if (!errors.newPassword && String(newPassword) === String(currentPassword)) {
    errors.newPassword = 'New password must differ from the current password.';
  }
  return errors;
}

/**
 * Only same-origin relative paths are accepted as a post-authentication return target.
 * Prevents open redirects via crafted `returnTo` values.
 */
export function sanitizeReturnTo(value, fallback = '/') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return fallback;
  if (trimmed.startsWith('/login') || trimmed.startsWith('/reset-password') || trimmed.startsWith('/forgot-password')) {
    return fallback;
  }
  return trimmed;
}

export function maskEmail(email) {
  const value = String(email || '');
  const at = value.indexOf('@');
  if (at <= 0) return value ? `${value[0]}•••` : '';
  return `${value[0]}•••${value.slice(at)}`;
}

export function firstErrorMessage(errors) {
  const key = Object.keys(errors || {})[0];
  return key ? errors[key] : null;
}
