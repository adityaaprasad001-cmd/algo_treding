/**
 * KYC domain constants (module AUTH-001 §7).
 * Document requirements are configuration-driven — adjust KYC_REQUIREMENTS instead of
 * hard-coding checks inside components.
 */
export const KYC_STATUS = Object.freeze({
  NOT_STARTED: 'NOT_STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  ACTION_REQUIRED: 'ACTION_REQUIRED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
});

/** Statuses in which the owner may edit sections. */
export const KYC_EDITABLE_STATUSES = Object.freeze([
  KYC_STATUS.NOT_STARTED,
  KYC_STATUS.IN_PROGRESS,
  KYC_STATUS.ACTION_REQUIRED,
  KYC_STATUS.REJECTED,
]);

export const KYC_STATUS_META = Object.freeze({
  NOT_STARTED: {
    label: 'Not started',
    tone: 'neutral',
    description: 'Verification has not been started. Complete the four sections to submit an application.',
  },
  IN_PROGRESS: {
    label: 'In progress',
    tone: 'info',
    description: 'Some verification sections are still pending.',
  },
  SUBMITTED: {
    label: 'Submitted',
    tone: 'info',
    description: 'Application received and queued for review.',
  },
  UNDER_REVIEW: {
    label: 'Under review',
    tone: 'warning',
    description: 'A reviewer is checking the submitted details. Sections are locked until a decision is recorded.',
  },
  ACTION_REQUIRED: {
    label: 'Action required',
    tone: 'warning',
    description: 'A reviewer requested a correction. Update the affected section and resubmit.',
  },
  APPROVED: {
    label: 'Approved',
    tone: 'success',
    description: 'Verification approved (simulated in demo mode).',
  },
  REJECTED: {
    label: 'Rejected',
    tone: 'danger',
    description: 'The application was rejected (simulated). Review the reason and next steps.',
  },
});

export const KYC_STEPS = Object.freeze([
  { id: 'personalDetails', label: 'Personal details', shortLabel: 'Personal', path: '/kyc/personal-details', weight: 25 },
  { id: 'identityDetails', label: 'Identity verification', shortLabel: 'Identity', path: '/kyc/identity', weight: 25 },
  { id: 'addressDetails', label: 'Address verification', shortLabel: 'Address', path: '/kyc/address', weight: 20 },
  { id: 'bankDetails', label: 'Bank account', shortLabel: 'Bank', path: '/kyc/bank-details', weight: 30 },
]);

export const KYC_REVIEW_STEP = Object.freeze({
  id: 'review',
  label: 'Review & submit',
  shortLabel: 'Review',
  path: '/kyc/review',
});

export const KYC_DOCUMENT_CATEGORIES = Object.freeze({
  IDENTITY: 'identity',
  ADDRESS: 'address',
  BANK: 'bank',
});

/**
 * Identity document options (configurable). Aadhaar is deliberately absent: it is not
 * assumed mandatory and no Aadhaar collection or verification exists in this mock.
 * `numberValidator` is a FORMAT check only — it never verifies the document.
 */
export const IDENTITY_DOCUMENT_TYPES = Object.freeze([
  { value: 'PAN_CARD', label: 'PAN card (India)', numberLabel: 'PAN number', numberPlaceholder: 'ABCDE1234F', numberRequired: true, numberValidator: 'pan' },
  { value: 'PASSPORT', label: 'Passport', numberLabel: 'Passport number', numberPlaceholder: 'e.g. J1234567', numberRequired: true, numberValidator: 'alphanumeric6to12' },
  { value: 'DRIVING_LICENCE', label: 'Driving licence', numberLabel: 'Licence number', numberPlaceholder: 'e.g. KA01 20140001234', numberRequired: true, numberValidator: 'alphanumeric8to20' },
  { value: 'OTHER_ID', label: 'Other government photo ID', numberLabel: 'Document number (optional)', numberPlaceholder: '', numberRequired: false, numberValidator: 'none' },
]);

export const ADDRESS_PROOF_TYPES = Object.freeze([
  { value: 'UTILITY_BILL', label: 'Utility bill (electricity / gas / telephone)' },
  { value: 'RENTAL_AGREEMENT', label: 'Rental agreement' },
  { value: 'PROPERTY_TAX', label: 'Property tax receipt' },
  { value: 'BANK_STATEMENT', label: 'Bank statement (address page)' },
]);

export const BANK_PROOF_TYPES = Object.freeze([
  { value: 'CANCELLED_CHEQUE', label: 'Cancelled cheque' },
  { value: 'PASSBOOK_PAGE', label: 'Passbook front page' },
  { value: 'BANK_LETTER', label: 'Bank account confirmation letter' },
]);

export const BANK_ACCOUNT_TYPES = Object.freeze([
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'CURRENT', label: 'Current' },
]);

/** Country table drives phone + postal-code validation and dial-code display. */
export const COUNTRIES = Object.freeze([
  { value: 'IN', label: 'India', dialCode: '+91', phonePattern: '^[6-9]\\d{9}$', postalPattern: '^\\d{6}$', postalLabel: 'PIN code' },
  { value: 'US', label: 'United States', dialCode: '+1', phonePattern: '^\\d{10}$', postalPattern: '^\\d{5}(-\\d{4})?$', postalLabel: 'ZIP code' },
  { value: 'GB', label: 'United Kingdom', dialCode: '+44', phonePattern: '^\\d{10}$', postalPattern: '^[A-Z]{1,2}\\d[A-Z\\d]?\\s*\\d[A-Z]{2}$', postalLabel: 'Postcode' },
  { value: 'AE', label: 'United Arab Emirates', dialCode: '+971', phonePattern: '^\\d{9}$', postalPattern: '', postalLabel: 'Postal code (optional)' },
  { value: 'SG', label: 'Singapore', dialCode: '+65', phonePattern: '^\\d{8}$', postalPattern: '^\\d{6}$', postalLabel: 'Postal code' },
  { value: 'AU', label: 'Australia', dialCode: '+61', phonePattern: '^\\d{9}$', postalPattern: '^\\d{4}$', postalLabel: 'Postcode' },
  { value: 'CA', label: 'Canada', dialCode: '+1', phonePattern: '^\\d{10}$', postalPattern: '^[A-Z]\\d[A-Z]\\s?\\d[A-Z]\\d$', postalLabel: 'Postal code' },
  { value: 'DE', label: 'Germany', dialCode: '+49', phonePattern: '^\\d{10,11}$', postalPattern: '^\\d{5}$', postalLabel: 'Postal code' },
  { value: 'OTHER', label: 'Other', dialCode: '', phonePattern: '^\\+?\\d{7,15}$', postalPattern: '', postalLabel: 'Postal code (optional)' },
]);

export const DOCUMENT_RULES = Object.freeze({
  acceptedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'],
  acceptedExtensions: ['.pdf', '.png', '.jpg', '.jpeg'],
  maxFileSizeBytes: 5 * 1024 * 1024,
  maxFileSizeLabel: '5 MB',
});

/**
 * Configurable requirements. Flip a flag here to relax a section or document requirement —
 * forms, the service and the review screen all read this single configuration.
 */
export const KYC_REQUIREMENTS = Object.freeze({
  personalDetails: { required: true },
  identityDetails: { required: true, documentRequired: true },
  addressDetails: { required: true, documentRequired: true },
  bankDetails: { required: true, documentRequired: true },
  declarations: { required: true },
});

export const KYC_TIMELINE_EVENT_META = Object.freeze({
  ACCOUNT_CREATED: { label: 'Account created', tone: 'neutral' },
  SECTION_SAVED: { label: 'Section saved', tone: 'info' },
  DOCUMENT_UPLOADED: { label: 'Document uploaded (simulated)', tone: 'info' },
  DOCUMENT_REMOVED: { label: 'Document removed', tone: 'neutral' },
  SUBMITTED: { label: 'Application submitted', tone: 'info' },
  RESUBMITTED: { label: 'Application resubmitted', tone: 'info' },
  REVIEW_STARTED: { label: 'Review started', tone: 'warning' },
  ACTION_REQUIRED: { label: 'Correction requested', tone: 'warning' },
  APPROVED: { label: 'Approved (simulated)', tone: 'success' },
  REJECTED: { label: 'Rejected (simulated)', tone: 'danger' },
  RESET: { label: 'Demo reset', tone: 'neutral' },
});

export const DEMO_SUBMISSION_DISCLOSURE =
  'DEMO MODE — This is a simulated frontend submission. No identity documents or personal information have been transmitted to a verification provider.';

export const DECLARATION_PLACEHOLDER =
  'Placeholder declaration — pending legal review. I confirm that the information provided is accurate and complete to the best of my knowledge and authorise verification of the submitted details by the operator.';

export const TERMS_PLACEHOLDER =
  'Placeholder acknowledgement — pending legal review. I acknowledge the Terms of Service and Privacy Policy placeholders shown here.';
