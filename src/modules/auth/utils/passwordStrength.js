import { PASSWORD_POLICY } from '../constants/authConstants';

export const PASSWORD_RULES = Object.freeze([
  { id: 'length', label: `At least ${PASSWORD_POLICY.minLength} characters`, test: (p) => p.length >= PASSWORD_POLICY.minLength },
  { id: 'upper', label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'digit', label: 'One number', test: (p) => /\d/.test(p) },
  { id: 'symbol', label: 'One symbol (e.g. ! @ # $)', test: (p) => /[^A-Za-z0-9]/.test(p) },
]);

/**
 * Deterministic password strength guidance (frontend UX aid only — not a security control).
 * score: 0 Weak · 1 Weak · 2 Fair · 3 Good · 4 Strong · 5 Very strong
 */
export function evaluatePasswordStrength(password = '') {
  const value = String(password || '');
  const checks = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    passed: rule.test(value),
  }));
  const passedCount = checks.filter((c) => c.passed).length;
  const lengthOk = value.length >= PASSWORD_POLICY.minLength;
  const classCount = checks.filter((c) => c.id !== 'length' && c.passed).length;

  let score = 0;
  if (value.length > 0) score = 1;
  if (lengthOk && classCount >= 2) score = 2;
  if (lengthOk && classCount >= 3) score = 3;
  if (lengthOk && classCount >= 4) score = 4;
  if (value.length >= 14 && classCount >= 4) score = 5;

  const labelMap = { 0: 'No password', 1: 'Weak', 2: 'Fair', 3: 'Good', 4: 'Strong', 5: 'Very strong' };
  const toneMap = { 0: 'neutral', 1: 'danger', 2: 'warning', 3: 'accent', 4: 'success', 5: 'success' };

  return {
    score,
    label: labelMap[score],
    tone: toneMap[score],
    checks,
    passedCount,
    isAcceptable: lengthOk && classCount >= PASSWORD_POLICY.minCharacterClasses,
    percentage: Math.round((passedCount / checks.length) * 100),
  };
}
