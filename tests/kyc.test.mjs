// Unit tests — KYC validation, masking, progress, access policy, service contract, mock workflow, store.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, loadFresh, installBrowserGlobals, closeServer } from './helpers/viteTestHelper.mjs';

installBrowserGlobals();

let mods;
before(async () => {
  mods = await loadModules({
    constants: '/src/modules/kyc/constants/kycConstants.js',
    validation: '/src/modules/kyc/utils/kycValidation.js',
    masking: '/src/modules/kyc/utils/masking.js',
    progress: '/src/modules/kyc/utils/kycProgress.js',
    policy: '/src/modules/kyc/policy/kycAccessPolicy.js',
    kycService: '/src/modules/kyc/services/kycService.js',
    mockKyc: '/src/modules/kyc/services/mockKycService.js',
    kycStore: '/src/modules/kyc/store/useKycStore.js',
    authStore: '/src/modules/auth/store/useAuthStore.js',
    previews: '/src/modules/kyc/utils/documentPreviews.js',
  });
});
after(async () => { await closeServer(); });
const m = () => mods;

const VALID_PERSONAL = {
  fullName: 'Aarav Sharma',
  dateOfBirth: '1990-05-14',
  email: 'owner@algocontrol.demo',
  mobile: '9876543210',
  countryOfResidence: 'IN',
  nationality: 'Indian',
  residentialAddress: '12 Lake View Apartments, Pune',
};
const VALID_ADDRESS = { line1: '12 Lake View Apartments', city: 'Pune', state: 'Maharashtra', country: 'IN', postalCode: '411001', proofType: 'BANK_STATEMENT' };
const VALID_BANK = { accountHolderName: 'Aarav Sharma', bankName: 'ICICI Bank', accountNumber: '001101523456', confirmAccountNumber: '001101523456', ifsc: 'ICIC0000011', accountType: 'SAVINGS' };

function fakeFile(name, type, size = 10) {
  return new File(['x'.repeat(Math.max(1, size))], name, { type });
}
/** Stand-in for the browser-only synthetic sample generator (canvas is unavailable in Node). */
function syntheticFile(label) {
  const slug = String(label).toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 32);
  return fakeFile(`SYNTHETIC_SAMPLE_${slug || 'DOCUMENT'}.png`, 'image/png', 2048);
}

/**
 * Fill every section on a fresh mock instance, in the order the UI uses:
 * enter details -> upload the section's document -> save the section.
 */
async function completeProfile(svc) {
  await svc.savePersonalDetails(VALID_PERSONAL);
  // identity
  await svc.uploadDocument(syntheticFile('PAN CARD (INDIA)'), 'PAN_CARD', { category: 'identity' });
  await svc.saveIdentityDetails({ documentType: 'PAN_CARD', documentNumber: 'ABCDE1234F' });
  // address
  await svc.uploadDocument(syntheticFile('BANK STATEMENT'), 'BANK_STATEMENT', { category: 'address' });
  await svc.saveAddressDetails(VALID_ADDRESS);
  // bank
  await svc.uploadDocument(syntheticFile('CANCELLED CHEQUE'), 'CANCELLED_CHEQUE', { category: 'bank' });
  await svc.saveBankDetails(VALID_BANK);
  return svc;
}

// ------------------------------------------------------------------ validation
test('KYC-02 personal details: required fields, DOB (18+), email, phone by country', () => {
  const v = m().validation;
  const empty = v.validatePersonalDetails({});
  for (const k of ['fullName', 'dateOfBirth', 'email', 'countryOfResidence', 'nationality', 'mobile', 'residentialAddress']) assert.ok(empty[k], `${k} required`);
  assert.match(empty.fullName, /required/i);
  const underage = new Date(Date.now() - 10 * 365 * 86400e3).toISOString().slice(0, 10);
  assert.match(v.validatePersonalDetails({ ...VALID_PERSONAL, dateOfBirth: underage }).dateOfBirth, /18/);
  assert.match(v.validatePersonalDetails({ ...VALID_PERSONAL, dateOfBirth: '31-02-2000' }).dateOfBirth, /valid/i);
  assert.ok(v.validatePersonalDetails({ ...VALID_PERSONAL, email: 'nope' }).email);
  assert.ok(v.validatePersonalDetails({ ...VALID_PERSONAL, mobile: '12345' }).mobile, 'IN mobile must be 10 digits');
  assert.deepEqual(v.validatePersonalDetails(VALID_PERSONAL), {});
  // Country-based phone rules: US numbers accept 10 digits with a different format message
  const us = { ...VALID_PERSONAL, countryOfResidence: 'US', nationality: 'American', mobile: '4155550132' };
  assert.deepEqual(v.validatePersonalDetails(us), {});
  assert.ok(v.validatePersonalDetails({ ...us, mobile: '415555013' }).mobile);
});

test('KYC-03 identity: document type must be one of the selector options; Aadhaar is NOT offered or required', () => {
  const v = m().validation;
  const types = m().constants.IDENTITY_DOCUMENT_TYPES.map((t) => t.value);
  assert.ok(types.includes('PAN_CARD') && types.includes('PASSPORT') && types.includes('DRIVING_LICENCE') && types.includes('OTHER_ID'));
  assert.ok(!types.some((t) => /AADHAAR/i.test(t)), 'no Aadhaar option');
  assert.ok(!JSON.stringify(m().constants.IDENTITY_DOCUMENT_TYPES).includes('Aadhaar'), 'no Aadhaar anywhere in identity options');
  assert.equal(v.validateIdentityDetails(null).documentType, 'Select a document type.');
  assert.ok(v.validateIdentityDetails({ documentType: 'NOPE', documentNumber: 'x' }).documentType);
  // PAN: 5 letters, 4 digits, 1 letter — case-insensitive, normalised to upper case
  assert.match(v.validatePANFormat('abcde1234'), /valid PAN/);
  assert.match(v.validatePANFormat('ABCDE1234'), /valid PAN/);
  assert.equal(v.validatePANFormat('abcde1234f'), null, 'valid PAN (upper-cased internally)');
  assert.equal(v.validatePANFormat('abcde1234f'), null, 'valid PAN (case-insensitive)');
  assert.match(v.validateDocumentNumber('', 'PAN_CARD'), /required/);
  assert.equal(v.validateDocumentNumber('', 'OTHER_ID'), null, 'number optional for OTHER_ID');
  assert.match(v.validateDocumentNumber('ABC', 'PASSPORT'), /6–12/);
  assert.ok(v.validateDocumentNumber('ABC', 'PASSPORT'), 'passport number too short');
  assert.deepEqual(v.validateIdentityDetails({ documentType: 'PASSPORT', documentNumber: 'J1234567' }), {});
});

test('KYC-05/07 address + bank validation: postal code by country, IFSC format, account number', () => {
  const v = m().validation;
  assert.ok(v.validatePostalCode('4110', 'IN'), 'IN pin code must be 6 digits');
  assert.equal(v.validatePostalCode('411001', 'IN'), null);
  assert.equal(v.validatePostalCode('94105', 'US'), null);
  assert.ok(v.validatePostalCode('9410', 'US'));
  assert.deepEqual(v.validateAddressDetails(VALID_ADDRESS), {});

  assert.match(String(v.validateIfsc('ICIC00001')), /IFSC/, 'IFSC is 11 chars');
  assert.match(String(v.validateIfsc('1CIC0000011')), /IFSC/, 'IFSC starts with a letter');
  assert.equal(v.validateIfsc('icic0000011'), null, 'valid IFSC passes (case-insensitive)');
  assert.match(String(v.validateAccountNumber('1234')), /6–18/, 'account number too short');
  assert.deepEqual(v.validateBankDetails(VALID_BANK), {});
  assert.match(v.validateAccountNumberMatch('001101523456', '001101523457'), /match/i);
  assert.equal(v.validateAccountNumberMatch('001101523456', '001101523456'), null);
});

test('KYC-04 document file rules: type, extension, size, empty', () => {
  const v = m().validation;
  const rules = m().constants.DOCUMENT_RULES;
  assert.equal(rules.maxFileSizeBytes, 5 * 1024 * 1024);
  assert.deepEqual([...rules.acceptedMimeTypes].sort(), ['application/pdf', 'image/jpeg', 'image/png']);
  assert.equal(v.validateFile(null).code, 'NO_FILE');
  assert.equal(v.validateFile(fakeFile('doc.exe', 'application/octet-stream', 10)).code, 'INVALID_TYPE');
  assert.equal(v.validateFile(fakeFile('doc.pdf', 'application/pdf', 10)).ok, true);
  assert.equal(v.validateFile(fakeFile('photo.PNG', 'image/png', 10)).ok, true);
  assert.equal(v.validateFile(fakeFile('big.pdf', 'application/pdf', rules.maxFileSizeBytes + 1)).code, 'FILE_TOO_LARGE');
  assert.equal(v.validateFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }).code, 'EMPTY_FILE');
  // extension must match even if the MIME type is allowed
  // extension must be accepted even when the MIME type is allowed
  assert.equal(v.validateFile(fakeFile('tricky.pdf.exe', 'application/pdf', 10)).code, 'INVALID_TYPE', 'extension AND mime must both be allowed');
  assert.equal(v.validateFile(fakeFile('photo.png', 'application/x-msdownload', 10)).code, 'INVALID_TYPE', 'allowed extension with a disallowed mime is rejected');
  // unknown/empty MIME types are accepted when the extension is allowed (common for .pdf from some OSes)
  assert.equal(v.validateFile(fakeFile('scan.PDF', '', 10)).ok, true);
});

// ------------------------------------------------------------------ masking
test('KYC-09/18 masking: account, document, mobile, email never expose full values', () => {
  const mk = m().masking;
  const acct = mk.maskAccountNumber('001101523456');
  assert.ok(acct.endsWith('3456') && !acct.includes('00110152') && acct.includes('•'));
  assert.equal(mk.maskAccountNumber(''), '—');
  assert.equal(mk.maskAccountNumber('123'), '••••');
  const doc = mk.maskDocumentNumber('ABCDE1234F');
  assert.equal(doc, 'AB••••••4F');
  assert.equal(mk.maskDocumentNumber('J1234567'), 'J••••••7');
  const mob = mk.maskMobile('9876543210', '+91');
  assert.equal(mob, '+91 ••••• 3210');
  assert.equal(mk.maskEmailAddress('owner@algocontrol.demo'), 'o•••@algocontrol.demo');
});

// ------------------------------------------------------------------ progress & policy
test('KYC-01 progress: completion %, per-step completeness, next action, submission gate', async () => {
  const svc = (await loadFresh('/src/modules/kyc/services/mockKycService.js')).mockKycService;
  const { profile } = await svc.getKycProfile({ defaultEmail: 'owner@algocontrol.demo' });
  const p = m().progress;
  assert.equal(p.computeCompletionPercent(profile), 0);
  assert.equal(p.computeStepCompletion(profile).length, 4);
  assert.ok(p.computeStepCompletion(profile).every((s) => !s.complete && s.missing.length > 0));
  assert.equal(p.getNextAction(profile).path, '/kyc/personal-details');
  assert.equal(p.canSubmit(profile).ok, false);
  assert.deepEqual(p.canSubmit(profile).incompleteSections.sort(), ['addressDetails', 'bankDetails', 'identityDetails', 'personalDetails']);

  await svc.savePersonalDetails(VALID_PERSONAL);
  const after = (await svc.getKycProfile()).profile;
  assert.equal(after.status, m().constants.KYC_STATUS.IN_PROGRESS);
  assert.equal(p.computeCompletionPercent(after), 25);
  assert.equal(p.getNextAction(after).path, '/kyc/identity');
  const noDoc = await svc.saveIdentityDetails({ documentType: 'PAN_CARD', documentNumber: 'ABCDE1234F' });
  assert.equal(noDoc.ok, false, 'identity cannot be saved before its document is uploaded');
  assert.equal(noDoc.errors.document, 'Upload the required document before continuing.');
  const saved = (await svc.getKycProfile()).profile;
  assert.equal(p.computeCompletionPercent(saved), 25, 'identity still incomplete without a document');
  await svc.uploadDocument(syntheticFile('PAN CARD (INDIA)'), 'PAN_CARD', { category: 'identity' });
  await svc.saveIdentityDetails({ documentType: 'PAN_CARD', documentNumber: 'ABCDE1234F' });
  await svc.uploadDocument(syntheticFile('BANK STATEMENT'), 'BANK_STATEMENT', { category: 'address' });
  await svc.saveAddressDetails(VALID_ADDRESS);
  await svc.uploadDocument(syntheticFile('CANCELLED CHEQUE'), 'CANCELLED_CHEQUE', { category: 'bank' });
  await svc.saveBankDetails(VALID_BANK);
  const full = (await svc.getKycProfile()).profile;
  assert.equal(p.computeCompletionPercent(full), 100);
  assert.equal(p.canSubmit(full).incompleteSections.length, 0);
  assert.equal(p.canSubmit(full).declarationsOk, false, 'declarations not yet accepted');
  assert.equal(p.canSubmit(full).ok, false);
  assert.equal(p.getNextAction(full).path, '/kyc/review');
  // document/type mismatch must count as incomplete
  const mismatch = { ...full, identityDetails: { ...full.identityDetails, documentType: 'PASSPORT' } };
  assert.equal(p.computeStepCompletion(mismatch).find((s) => s.id === 'identityDetails').complete, false);
});

test('KYC-19 / INT policy: central access policy — all statuses allow trading; locked statuses block step editing', () => {
  const pol = m().policy;
  const S = m().constants.KYC_STATUS;
  const statuses = Object.values(S);
  assert.equal(statuses.length, 7);
  for (const s of statuses) {
    const access = pol.getKycAccess(s);
    assert.equal(access.tradingAccess, true, `${s} must not alter trading access`);
    assert.ok(access.notice && access.notice.title && access.chip && access.chip.label, `${s} has notice + chip`);
    assert.equal(typeof access.allowKycEditing, 'boolean');
    assert.equal(typeof access.allowSubmission, 'boolean');
  }
  assert.equal(pol.getKycAccess(S.UNDER_REVIEW).allowKycEditing, false);
  assert.equal(pol.getKycAccess(S.SUBMITTED).allowKycEditing, false);
  assert.equal(pol.getKycAccess(S.APPROVED).allowKycEditing, false);
  assert.equal(pol.getKycAccess(S.UNDER_REVIEW).redirectTo, '/kyc/status');
  for (const s of [S.NOT_STARTED, S.IN_PROGRESS, S.ACTION_REQUIRED, S.REJECTED]) assert.equal(pol.getKycAccess(s).allowKycEditing, true, `${s} editable`);
  assert.equal(pol.getKycAccess('BOGUS'), pol.getKycAccess(S.NOT_STARTED), 'unknown status falls back safely');
  // Policy must not reference trading internals
  const src = JSON.stringify(pol.KYC_ACCESS_POLICY);
  assert.ok(!/killSwitch|positions|orders|strategies/i.test(src), 'policy does not touch trading structures');
});

// ------------------------------------------------------------------ service contract
test('KYC service adapter exposes exactly the 10 mandated methods backed by the mock', () => {
  const required = ['getKycProfile', 'savePersonalDetails', 'saveIdentityDetails', 'saveAddressDetails', 'saveBankDetails', 'uploadDocument', 'removeDocument', 'submitKyc', 'getKycStatus', 'getKycTimeline'];
  for (const name of required) {
    assert.equal(typeof m().kycService.kycService[name], 'function', `adapter missing ${name}`);
    assert.equal(typeof m().mockKyc.mockKycService[name], 'function', `mock missing ${name}`);
  }
  const keys = Object.keys(m().kycService.kycService);
  assert.deepEqual(keys.filter((k) => k !== 'demo').sort(), [...required].sort(), 'adapter exposes exactly the 10 mandated methods');
  assert.deepEqual(Object.keys(m().kycService.kycService.demo).sort(), ['applyMockReviewOutcome', 'resetMockKyc'], 'demo controls namespaced');
  for (const name of required) assert.equal(typeof m().kycService.kycService[name], 'function');
});

test('KYC mock: initial profile is NOT_STARTED with prefilled email and an empty timeline seed; save validates and locks', async () => {
  const svc = (await loadFresh('/src/modules/kyc/services/mockKycService.js')).mockKycService;
  const { profile } = await svc.getKycProfile({ defaultEmail: 'Owner@AlgoControl.demo' });
  assert.equal(profile.status, 'NOT_STARTED');
  assert.equal(profile.personalDetails.email, 'owner@algocontrol.demo', 'prefilled email is normalised to lower case');
  assert.ok(!JSON.stringify(profile).includes('Owner@'), 'no un-normalised email');
  assert.ok(Array.isArray(profile.documents) && profile.documents.length === 0);
  assert.equal(profile.declarations.accepted, false);

  const invalid = await svc.savePersonalDetails({ fullName: '' });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.code, 'VALIDATION');
  assert.ok(invalid.errors.fullName);
  assert.equal((await svc.getKycProfile()).profile.status, 'NOT_STARTED', 'invalid save does not change status');

  const status = await svc.getKycStatus();
  assert.equal(status.status, 'NOT_STARTED');
  assert.equal(status.completionPercent, 0);
  const timeline = await svc.getKycTimeline();
  assert.ok(Array.isArray(timeline.timeline) && timeline.timeline.length >= 1, 'timeline seeded with account creation');
  for (const e of timeline.timeline) assert.ok(e.id && e.at && e.type && e.label, 'timeline events carry id/at/type/label');
});

test('KYC-10/11 submit: gated on sections + declarations; produces UNDER_REVIEW, reference, version, timeline, disclosure', async () => {
  const svc = (await loadFresh('/src/modules/kyc/services/mockKycService.js')).mockKycService;
  const blocked = await svc.submitKyc({ declarations: { accepted: true, termsAccepted: true } });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'INCOMPLETE');
  assert.ok(blocked.incompleteSections.includes('personalDetails'));

  await completeProfile(svc);
  const noDecl = await svc.submitKyc({ declarations: { accepted: true, termsAccepted: false } });
  assert.equal(noDecl.ok, false);
  assert.equal(noDecl.code, 'INCOMPLETE');
  assert.deepEqual(noDecl.incompleteSections, []);
  assert.equal(noDecl.declarationsOk, false);

  const submitted = await svc.submitKyc({ declarations: { accepted: true, termsAccepted: true } });
  assert.equal(submitted.ok, true);
  assert.equal(submitted.profile.status, 'UNDER_REVIEW');
  assert.match(submitted.profile.submission.reference, /^KYC-\d{8}-[A-Z0-9]{4}$/);
  assert.equal(submitted.profile.submission.version, 1);
  assert.ok(Date.parse(submitted.profile.submission.submittedAt));
  assert.equal(submitted.profile.declarations.accepted, true);
  assert.equal(submitted.reference, submitted.profile.submission.reference);
  assert.match(m().constants.DEMO_SUBMISSION_DISCLOSURE, /DEMO MODE/);
  assert.match(m().constants.DECLARATION_PLACEHOLDER, /placeholder|legal review/i, 'declaration text is labelled placeholder');
  assert.match(m().constants.TERMS_PLACEHOLDER, /placeholder|legal review/i, 'terms text is labelled placeholder');
  const tl = await svc.getKycTimeline();
  assert.ok(tl.timeline.some((e) => e.type === 'SUBMITTED'), 'timeline has SUBMITTED event');
  assert.ok(tl.timeline.some((e) => e.detail.includes(submitted.profile.submission.reference)), 'timeline event cites the reference');

  // locked while under review
  const locked = await svc.savePersonalDetails(VALID_PERSONAL);
  assert.equal(locked.ok, false);
  assert.equal(locked.code, 'LOCKED');
});

test('KYC-12..17 mock review outcomes: SUBMITTED, UNDER_REVIEW, ACTION_REQUIRED, REJECTED, APPROVED, resubmission, reset', async () => {
  const svc = (await loadFresh('/src/modules/kyc/services/mockKycService.js')).mockKycService;
  const S = m().constants.KYC_STATUS;
  const premature = await svc.applyMockReviewOutcome(S.APPROVED);
  assert.equal(premature.ok, false);
  assert.equal(premature.code, 'INVALID_TRANSITION');
  const unknown = await svc.applyMockReviewOutcome('BOGUS_OUTCOME');
  assert.equal(unknown.code, 'INVALID_TRANSITION', 'unknown outcome on a not-yet-submitted profile is rejected');

  await completeProfile(svc);
  await svc.submitKyc({ declarations: { accepted: true, termsAccepted: true } });
  assert.equal((await svc.applyMockReviewOutcome(S.SUBMITTED)).profile.status, S.SUBMITTED);
  assert.equal((await svc.applyMockReviewOutcome(S.UNDER_REVIEW)).profile.status, S.UNDER_REVIEW);

  const action = await svc.applyMockReviewOutcome(S.ACTION_REQUIRED, { affectedSection: 'bankDetails', message: 'Bank proof is unreadable.' });
  assert.equal(action.profile.status, S.ACTION_REQUIRED);
  assert.equal(action.profile.review.affectedSection, 'bankDetails');
  assert.match(action.profile.review.message, /unreadable/);
  assert.equal(m().progress.getNextAction(action.profile).path, '/kyc/bank-details');

  // correction + resubmission
  const save = await svc.saveBankDetails({ ...VALID_BANK, bankName: 'ICICI Bank Ltd' });
  assert.equal(save.ok, true, 'ACTION_REQUIRED unlocks editing');
  const resub = await svc.submitKyc({ declarations: { accepted: true, termsAccepted: true } });
  assert.equal(resub.ok, true);
  assert.equal(resub.profile.status, S.UNDER_REVIEW);
  assert.equal(resub.profile.resubmissionCount, 1);
  assert.equal(resub.profile.submission.version, 2);
  assert.notEqual(resub.profile.submission.reference, action.profile.submission.reference);

  const rejected = await svc.applyMockReviewOutcome(S.REJECTED, { affectedSection: 'identityDetails', message: 'Synthetic rejection reason: identity document could not be read.' });
  assert.equal(rejected.profile.status, S.REJECTED);
  assert.equal(rejected.profile.review.resubmissionAllowed, true);
  assert.equal(m().progress.getNextAction(rejected.profile).path, '/kyc/review');

  const approved = await svc.applyMockReviewOutcome(S.APPROVED);
  assert.equal(approved.profile.status, S.APPROVED);
  assert.equal(approved.profile.review.decision, S.APPROVED);
  assert.equal(m().policy.getKycAccess(S.APPROVED).allowKycEditing, false);

  const timeline = await svc.getKycTimeline();
  const types = timeline.timeline.map((e) => e.type);
  for (const t of ['SUBMITTED', 'REVIEW_STARTED', 'ACTION_REQUIRED', 'RESUBMITTED', 'REJECTED', 'APPROVED']) assert.ok(types.includes(t), `timeline has ${t}: ${types}`);

  const reset = await svc.resetMockKyc({ defaultEmail: 'owner@algocontrol.demo' });
  assert.equal(reset.profile.status, S.NOT_STARTED);
  assert.equal(m().progress.computeCompletionPercent(reset.profile), 0);
  assert.equal(reset.profile.personalDetails.email, 'owner@algocontrol.demo');
});

test('KYC-04/06/08 documents: metadata only (never file contents), one per category, replace/remove, type must match', async () => {
  const svc = (await loadFresh('/src/modules/kyc/services/mockKycService.js')).mockKycService;
  // Save identity with a PAN selection first (upload precedes save, as in the UI)
  const pan = syntheticFile('PAN CARD (INDIA)');
  const up = await svc.uploadDocument(pan, 'PAN_CARD', { category: 'identity', onProgress: () => {} });
  assert.equal(up.ok, true);
  const doc = up.document;
  assert.equal(doc.category, 'identity');
  assert.equal(doc.documentType, 'PAN_CARD');
  assert.equal(doc.documentTypeLabel, 'PAN card (India)');
  assert.equal(doc.status, 'UPLOADED_SIMULATED');
  assert.equal(doc.synthetic, true, 'SYNTHETIC_* files are flagged');
  assert.equal(doc.previewKind, 'image');
  assert.match(doc.id, /^DOC-\d+$/);
  assert.deepEqual(Object.keys(doc).sort(), ['category', 'documentType', 'documentTypeLabel', 'fileName', 'fileSize', 'id', 'mimeType', 'previewKind', 'status', 'synthetic', 'uploadedAt']);
  assert.ok(!('content' in doc) && !('data' in doc) && !('base64' in doc), 'no file contents stored');
  const saved = await svc.saveIdentityDetails({ documentType: 'PAN_CARD', documentNumber: 'ABCDE1234F' });
  assert.equal(saved.ok, true);
  assert.equal(saved.profile.identityDetails.documentId, doc.id, 'section links to its document');

  // Mismatched uploads / saves
  const bad = await svc.uploadDocument(fakeFile('a.exe', 'application/octet-stream', 10), 'PAN_CARD', { category: 'identity' });
  assert.equal(bad.code, 'INVALID_TYPE');
  const mismatchType = await svc.uploadDocument(fakeFile('dl.png', 'image/png', 10), 'DRIVING_LICENCE', { category: 'identity' });
  assert.equal(mismatchType.ok, false, 'upload must match the type selected for the section');
  assert.equal(mismatchType.code, 'TYPE_MISMATCH');
  const wrongSave = await svc.saveIdentityDetails({ documentType: 'PASSPORT', documentNumber: 'J1234567' });
  assert.equal(wrongSave.ok, false, 'saving with a different type than the uploaded document is rejected');

  // Replace keeps one document per category
  const second = syntheticFile('PAN CARD (INDIA) REPLACEMENT');
  const replaced = await svc.uploadDocument(second, 'PAN_CARD', { category: 'identity' });
  assert.equal(replaced.ok, true);
  assert.equal(replaced.profile.documents.filter((d) => d.category === 'identity').length, 1, 'one document per category');
  assert.equal(replaced.document.fileName, second.name);
  const notSynthetic = await svc.uploadDocument(fakeFile('real-looking.png', 'image/png', 10), 'PAN_CARD', { category: 'identity' });
  assert.equal(notSynthetic.document.synthetic, false);

  // Replacement keeps a single record per category (stable id) with the new file's metadata.
  const currentId = notSynthetic.document.id;
  const removed = await svc.removeDocument(currentId);
  assert.equal(removed.ok, true);
  assert.equal(removed.profile.documents.length, 0);
  assert.equal(removed.profile.identityDetails.documentId, null, 'section link cleared when its document is removed');
  assert.equal(m().progress.computeStepCompletion(removed.profile).find((x) => x.id === 'identityDetails').complete, false, 'identity incomplete again after removal');
  const missing = await svc.removeDocument('DOC-0000');
  assert.equal(missing.ok, false);
});

test('KYC store: loads once, saves through the service, submits, applies mock review, resets', async () => {
  const store = m().kycStore.useKycStore;
  store.getState().resetDemo({ defaultEmail: 'owner@algocontrol.demo' });
  await store.getState().resetDemo({ defaultEmail: 'owner@algocontrol.demo' });
  assert.equal(store.getState().profile.status, 'NOT_STARTED');
  assert.equal(store.getState().loading, false);
  await store.getState().ensureLoaded();
  const first = store.getState().profile;
  await store.getState().ensureLoaded();
  assert.equal(store.getState().profile, first, 'ensureLoaded is idempotent');

  const bad = await store.getState().savePersonalDetails({ fullName: '' });
  assert.equal(bad.ok, false);
  assert.equal(store.getState().error, null, 'validation errors are returned, not thrown into store.error');

  const ok = await store.getState().savePersonalDetails(VALID_PERSONAL);
  assert.equal(ok.ok, true);
  assert.equal(store.getState().profile.personalDetails.fullName, 'Aarav Sharma');

  const blocked = await store.getState().submitKyc({ declarations: { accepted: true, termsAccepted: true } });
  assert.equal(blocked.ok, false);
  assert.equal(store.getState().profile.status, 'IN_PROGRESS');

  await store.getState().uploadDocument(syntheticFile('PASSPORT'), 'PASSPORT', { category: 'identity' });
  await store.getState().saveIdentityDetails({ documentType: 'PASSPORT', documentNumber: 'J1234567' });
  await store.getState().uploadDocument(syntheticFile('BANK STATEMENT'), 'BANK_STATEMENT', { category: 'address' });
  await store.getState().saveAddressDetails(VALID_ADDRESS);
  const up = await store.getState().uploadDocument(syntheticFile('CANCELLED CHEQUE'), 'CANCELLED_CHEQUE', { category: 'bank' });
  assert.equal(up.ok, true);
  await store.getState().saveBankDetails(VALID_BANK);
  // Preview URLs are managed by the DocumentUpload component (object URLs); the store only holds metadata.
  m().previews.setPreviewUrl(up.document.id, 'blob:test');
  await store.getState().removeDocument(up.document.id);
  assert.equal(m().previews.getPreviewUrl(up.document.id), null, 'preview url revoked on remove');
  assert.equal(up.document.synthetic, true);
  await store.getState().uploadDocument(syntheticFile('CANCELLED CHEQUE'), 'CANCELLED_CHEQUE', { category: 'bank' });

  const sub = await store.getState().submitKyc({ declarations: { accepted: true, termsAccepted: true } });
  assert.equal(sub.ok, true);
  assert.equal(store.getState().profile.status, 'UNDER_REVIEW');
  assert.equal(store.getState().submitting, false);

  await store.getState().applyMockReview('ACTION_REQUIRED', { affectedSection: 'bankDetails', message: 'Please re-upload.' });
  assert.equal(store.getState().profile.status, 'ACTION_REQUIRED');
  await store.getState().resetDemo({ defaultEmail: 'owner@algocontrol.demo' });
  assert.equal(store.getState().profile.status, 'NOT_STARTED');
});

test('KYC-20 nothing from the KYC module is persisted to localStorage/sessionStorage', async () => {
  const svc = (await loadFresh('/src/modules/kyc/services/mockKycService.js')).mockKycService;
  await completeProfile(svc);
  await svc.submitKyc({ declarations: { accepted: true, termsAccepted: true } });
  const dump = JSON.stringify({ local: { ...globalThis.localStorage }, session: { ...globalThis.sessionStorage } });
  assert.ok(!dump.includes('Aarav') && !dump.includes('001101523456') && !dump.includes('ABCDE1234F') && !dump.includes('ICIC0000011') && !dump.includes('SYNTHETIC_SAMPLE'));
});
