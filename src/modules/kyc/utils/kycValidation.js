/**
 * Reusable KYC validators. Pure functions — used by the KYC service (authoritative) and
 * safe to reuse in the UI for instant feedback. Format checks only; nothing here verifies
 * an identity, a bank account or a document with any provider.
 */
import { COUNTRIES, DOCUMENT_RULES, IDENTITY_DOCUMENT_TYPES, KYC_REQUIREMENTS } from '../constants/kycConstants';

export function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function countryMeta(code) {
  return COUNTRIES.find((c) => c.value === code) || COUNTRIES.find((c) => c.value === 'OTHER');
}

export function normalizePhone(raw, dialCode) {
  const digits = digitsOnly(raw);
  const dc = digitsOnly(dialCode);
  if (dc && digits.startsWith(dc) && digits.length > dc.length) return digits.slice(dc.length);
  return digits;
}

export function validateRequired(value, label) {
  return String(value ?? '').trim() ? null : `${label} is required.`;
}

export function validateEmail(value, label = 'Email address') {
  if (!String(value ?? '').trim()) return `${label} is required.`;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim()) ? null : 'Enter a valid email address.';
}

export function validatePhone(value, countryCode) {
  const meta = countryMeta(countryCode);
  const national = normalizePhone(value, meta.dialCode);
  if (!national) return 'Mobile number is required.';
  const re = new RegExp(meta.phonePattern);
  if (!re.test(national)) {
    return `Enter a valid mobile number for ${meta.label}${meta.dialCode ? ` (${meta.dialCode})` : ''}.`;
  }
  return null;
}

export function validateDateOfBirth(value) {
  if (!value) return 'Date of birth is required.';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Enter a valid date of birth.';
  const now = new Date();
  if (d > now) return 'Date of birth cannot be in the future.';
  let age = now.getFullYear() - d.getFullYear();
  const monthDelta = now.getMonth() - d.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < d.getDate())) age -= 1;
  if (age < 18) return 'You must be at least 18 years old.';
  if (age > 100) return 'Enter a valid date of birth.';
  return null;
}

export function validatePostalCode(value, countryCode) {
  const meta = countryMeta(countryCode);
  const trimmed = String(value ?? '').trim();
  if (!meta.postalPattern) return null;
  if (!trimmed) return `${meta.postalLabel} is required.`;
  const re = new RegExp(meta.postalPattern, 'i');
  return re.test(trimmed) ? null : `Enter a valid ${meta.postalLabel.toLowerCase()}.`;
}

export function validateIfsc(value) {
  const v = String(value ?? '').trim().toUpperCase();
  if (!v) return 'IFSC code is required.';
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v) ? null : 'Enter a valid IFSC code (11 characters, e.g. HDFC0001234).';
}

export function validatePANFormat(value) {
  const v = String(value ?? '').trim().toUpperCase();
  if (!v) return 'PAN number is required.';
  return /^[A-Z]{5}\d{4}[A-Z]$/.test(v) ? null : 'Enter a valid PAN format (ABCDE1234F). Format check only — not verified.';
}

export function validateDocumentNumber(value, documentType) {
  const type = IDENTITY_DOCUMENT_TYPES.find((t) => t.value === documentType);
  if (!type) return 'Select a document type.';
  const v = String(value ?? '').trim().toUpperCase();
  if (!type.numberRequired && !v) return null;
  if (!v) return `${type.numberLabel} is required.`;
  switch (type.numberValidator) {
    case 'pan':
      return validatePANFormat(v);
    case 'alphanumeric6to12':
      return /^[A-Z0-9]{6,12}$/.test(v.replace(/\s/g, '')) ? null : 'Enter 6–12 letters/numbers (format check only).';
    case 'alphanumeric8to20':
      return /^[A-Z0-9]{8,20}$/.test(v.replace(/\s/g, '')) ? null : 'Enter 8–20 letters/numbers (format check only).';
    default:
      return null;
  }
}

export function validateAccountNumber(value) {
  const v = digitsOnly(value);
  if (!v) return 'Account number is required.';
  if (v.length < 6 || v.length > 18) return 'Account number must be 6–18 digits.';
  return null;
}

export function validateAccountNumberMatch(account, confirm) {
  if (!String(confirm ?? '').trim()) return 'Confirm the account number.';
  if (digitsOnly(account) !== digitsOnly(confirm)) return 'Account numbers do not match.';
  return null;
}

export function validateFile(file, rules = DOCUMENT_RULES) {
  if (!file) return { ok: false, code: 'NO_FILE', message: 'Choose a file to upload.' };
  const name = String(file.name || '').toLowerCase();
  const type = String(file.type || '').toLowerCase();
  // Both the extension and the reported MIME type must be allowed (a .exe claiming application/pdf is rejected).
  const extensionOk = rules.acceptedExtensions.some((ext) => name.endsWith(ext));
  const typeOk = rules.acceptedMimeTypes.includes(type) || type === '' || type === 'application/octet-stream';
  if (!extensionOk || !typeOk) {
    return { ok: false, code: 'INVALID_TYPE', message: `Unsupported file type. Use PDF, PNG or JPG${type ? ` (${type})` : ''}.` };
  }
  if (Number(file.size) > rules.maxFileSizeBytes) {
    return { ok: false, code: 'FILE_TOO_LARGE', message: `File is too large (${formatBytes(file.size)}). Maximum size is ${rules.maxFileSizeLabel}.` };
  }
  if (Number(file.size) <= 0) {
    return { ok: false, code: 'EMPTY_FILE', message: 'The selected file is empty.' };
  }
  return { ok: true };
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function assignError(errors, key, message) {
  if (message) errors[key] = message;
}

export function validatePersonalDetails(data) {
  const errors = {};
  if (!data) return { form: 'Personal details have not been provided.' };
  assignError(errors, 'fullName', validateRequired(data.fullName, 'Full legal name'));
  assignError(errors, 'dateOfBirth', validateDateOfBirth(data.dateOfBirth));
  assignError(errors, 'email', validateEmail(data.email));
  assignError(errors, 'countryOfResidence', validateRequired(data.countryOfResidence, 'Country of residence'));
  assignError(errors, 'nationality', validateRequired(data.nationality, 'Nationality'));
  assignError(errors, 'mobile', validatePhone(data.mobile, data.countryOfResidence));
  assignError(errors, 'residentialAddress', validateRequired(data.residentialAddress, 'Residential address'));
  return errors;
}

export function validateIdentityDetails(data) {
  const errors = {};
  if (!data) return { documentType: 'Select a document type.' };
  if (!IDENTITY_DOCUMENT_TYPES.some((t) => t.value === data.documentType)) {
    assignError(errors, 'documentType', 'Select a document type.');
  }
  assignError(errors, 'documentNumber', validateDocumentNumber(data.documentNumber, data.documentType));
  return errors;
}

export function validateAddressDetails(data) {
  const errors = {};
  if (!data) return { line1: 'Address line 1 is required.' };
  assignError(errors, 'line1', validateRequired(data.line1, 'Address line 1'));
  assignError(errors, 'city', validateRequired(data.city, 'City'));
  assignError(errors, 'state', validateRequired(data.state, 'State / region'));
  assignError(errors, 'country', validateRequired(data.country, 'Country'));
  assignError(errors, 'postalCode', validatePostalCode(data.postalCode, data.country));
  assignError(errors, 'proofType', validateRequired(data.proofType, 'Address proof type'));
  return errors;
}

export function validateBankDetails(data) {
  const errors = {};
  if (!data) return { accountHolderName: 'Account holder name is required.' };
  assignError(errors, 'accountHolderName', validateRequired(data.accountHolderName, 'Account holder name'));
  assignError(errors, 'bankName', validateRequired(data.bankName, 'Bank name'));
  assignError(errors, 'accountNumber', validateAccountNumber(data.accountNumber));
  assignError(errors, 'ifsc', validateIfsc(data.ifsc));
  assignError(errors, 'accountType', validateRequired(data.accountType, 'Account type'));
  return errors;
}

export function requirementFor(sectionId) {
  return KYC_REQUIREMENTS[sectionId] || { required: false };
}
