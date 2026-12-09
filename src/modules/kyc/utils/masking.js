/** Display masking for sensitive values. Full values live only in the in-memory KYC store. */

export function maskAccountNumber(value) {
  const digits = String(value ?? '').replace(/\s+/g, '');
  if (!digits) return '—';
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(12, Math.max(4, digits.length - 4)))}${digits.slice(-4)}`;
}

export function maskDocumentNumber(value) {
  const s = String(value ?? '').trim();
  if (!s) return '—';
  if (s.length <= 4) return '••••';
  if (s.length <= 8) return `${s[0]}${'•'.repeat(s.length - 2)}${s[s.length - 1]}`;
  return `${s.slice(0, 2)}${'•'.repeat(s.length - 4)}${s.slice(-2)}`;
}

export function maskMobile(value, dialCode = '') {
  const raw = String(value ?? '').trim();
  if (!raw) return '—';
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  const prefix = dialCode ? `${dialCode} ` : '';
  return `${prefix}••••• ${digits.slice(-4)}`;
}

export function maskEmailAddress(value) {
  const v = String(value ?? '');
  const at = v.indexOf('@');
  if (at <= 0) return v ? `${v[0]}•••` : '—';
  return `${v[0]}•••${v.slice(at)}`;
}

export function maskIp(value) {
  return String(value ?? '—');
}
