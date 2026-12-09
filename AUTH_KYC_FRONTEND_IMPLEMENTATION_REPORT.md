# AUTH-001 — Frontend Authentication, Account Onboarding & KYC
## Implementation Report

| | |
|---|---|
| **Ticket** | AUTH-001 |
| **Scope** | Frontend-only: authentication, account onboarding/KYC, security settings, shell integration, QA |
| **Codebase** | Personal Algo Trading Control Panel (React 19 · Vite · Tailwind · React Router 7 · Zustand 5 · JavaScript/JSX only) |
| **Report date** | 2026-12-04 (Asia/Calcutta) |
| **Overall acceptance** | **APPROVED — frontend deliverable complete** (see §16 for conditions and the one PARTIAL) |

> **Authentication and KYC currently operate through frontend mock services. No real authentication, identity verification, document transmission, email delivery or backend security has been implemented.**

---

## 1. Executive summary

AUTH-001 adds a complete, interactive authentication and onboarding layer to the existing trading terminal without touching its business logic. Three new, additive modules live under `src/modules/` — **auth**, **kyc**, and **account-security** — plus a small set of shared UI primitives. Each module is split into `constants / utils / services (interface + mock) / store / components / pages`, so that UI and state import only the service *interface*; a backend can replace the mock at the service layer without rebuilding any page.

What now exists:

- **Auth (M2)** — `/login`, `/login/mfa`, `/forgot-password`, `/reset-password`; a dedicated auth store with the mandated lifecycle; session bootstrap with a non-secret sessionStorage marker; `RequireAuth` / `PublicOnlyRoute` guards; idle + absolute session timers; logout and a session-expiry simulation. Public signup does **not** exist.
- **KYC (M3–M5)** — seven state-driven screens (`/kyc` overview, personal details, identity, address, bank details, review & submit, status & timeline) covering all seven statuses; an adapter with exactly the ten mandated methods; one central access policy; synthetic-only document handling with in-memory previews.
- **Security settings (M6)** — `/settings/security`: change password, MFA setup with recovery codes, active sessions with revocation, last sign-in, security activity timeline, sign-out and session-expiry simulation — all clearly labelled simulated.
- **Integration (M7)** — `/kyc/**` and `/settings/security` routes inside the protected shell; an additive `ACCOUNT_NAVIGATION` constant rendered by the Sidebar (Account section + identity + Sign out) and the MobileNav "More" sheet. `PRIMARY_NAVIGATION` and the app shell are unchanged.
- **QA (M8)** — `npm test` (43 unit tests, all passing), five Playwright E2E suites (M2 auth, KYC, M6 security, 5-viewport × all-routes sweep, trading regression — **347 checks, 0 failures**), clean production build.

Evidence summary (Chromium 1255 headless; Firefox/WebKit not available — `NOT TESTED`):

| Suite | Checks | Passed | Failed |
|---|---:|---:|---:|
| `npm test` — unit (`tests/*.test.mjs`) | 43 | 43 | 0 |
| E2E M2 auth (`/tmp/authkyc/m2_smoke.mjs`) | 27 | 27 | 0 |
| E2E KYC (`/tmp/authkyc/m3_m5_kyc_smoke.mjs`) | 52 | 52 | 0 |
| E2E M6 security (`/tmp/authkyc/m6_security_smoke.mjs`) | 28 | 28 | 0 |
| E2E viewports + integration (`m8_viewports_integration.mjs`) | 205 | 205 | 0 |
| E2E trading regression (`m8_trading_regression.mjs`) | 35 | 35 | 0 |

Preservation proof: every protected trading file is byte-identical to the M1 baseline (SHA-256), and the Kill Switch keeps its confirmation flow and semantics (§11).

---

## 2. Initial repository architecture (M1 baseline)

Read-only inspection before any edit; recorded in `/tmp/authkyc/baseline_manifest.sha256` (62 files: 58 `src/` files + `package.json`, `index.html`, `vite.config.js`, `tailwind.config.js`).

- **Stack**: React `^19.2.1` (installed 19.3.1), react-router-dom `^7.10.1` (7.18.7), Zustand `^5.0.9` (5.1.0), Recharts `^3.5.1` (3.11.3), lucide-react `^1.16.0` (1.87.0), Tailwind `^3.4.18`, Vite `^7.2.7` (installed 8.4.1; build banner reports v8.4.1). ESM; JS/JSX only; no TypeScript.
- **Shell**: `AppShell` owns `useMarketSimulation()` (1 s tick), `TopBar` (brand, broker/market pills, LIVE/paper counts, today's P&L, Kill Switch), `Sidebar` (≥768 px, `PRIMARY_NAVIGATION` 7 items + Data Source footer + `SimulationControlsPopover`), `MobileNav` (4 tabs + "More" sheet with Performance/Risk/Logs + diagnostics), `KillSwitchDialog`, `ToastNotification`.
- **Routing**: `router.jsx` with the 7 trading routes; `App.jsx` renders `AppRouter`.
- **State**: single `useTradingStore` (Zustand) — strategies, positions, orders, trades, account, logs, toasts, kill switch, simulation. Nothing persisted to browser storage.
- **Design tokens**: `DESIGN_TOKENS.minControlHeight: 44`, card radius 8, sidebar 196/220 px; palette `#0E1116 / #12161D / #1A1F28 / #232833`, text `#E6E9EF / #9AA3B2`, accent `#4C8DFF`, profit `#3DD68C`, loss `#FF7A6E`, warning `#F5A524`; Inter + JetBrains Mono.
- **Baseline build**: `npm run build` → exit 0 (pre-existing chunk-size warning noted, not "fixed").
- **Mock anchors**: capital ₹25,00,000; risk `{dailyLossLimit 35 000, maxCapitalPerStrategy 600 000, maxOpenPositions 6, maxOrderQty 500}`; `REFERENCE_DATE 2026-12-04`; tick 1 000 ms; stale threshold 5 000 ms.

---

## 3. Auth UI (M2)

| Route | Page | States implemented |
|---|---|---|
| `/login` | `LoginPage` | email + password with visibility toggle, inline accessible errors, "Forgot password?" link, demo-credential hint, generic "Email or password is incorrect." (no user enumeration), `returnTo` handling, session-expired / signed-out notices |
| `/login/mfa` | `MfaPage` | 6-box OTP (`OtpInput`: auto-advance, backspace, arrows, paste distribution, autofill), attempts remaining, expiry countdown, resend, recovery-code fallback (single-use, case-insensitive), "no challenge" fallback, lockout state |
| `/forgot-password` | `ForgotPasswordPage` | email → success state with masked address + **demo token** (`RST-NNNN`, 30 min); always `ok` to avoid enumeration |
| `/reset-password` | `ResetPasswordPage` | token validation (valid / expired / invalid / missing), strength meter, confirm match, success → login |

Password policy (shared util): minimum 10 characters with ≥3 of 4 character classes. Route guards: `RequireAuth` (→ `/login?returnTo=…`, sanitised against open redirects and auth loops) and `PublicOnlyRoute` (→ `returnTo` or `/`). `SessionBootstrap` resolves the mock session before any route renders.

---

## 4. KYC workflow (M3–M5)

State machine: `NOT_STARTED → IN_PROGRESS → UNDER_REVIEW → (ACTION_REQUIRED | REJECTED | APPROVED)` with `SUBMITTED` (queued) also representable; all transitions driven by the mock service, never by components.

| Screen | Highlights |
|---|---|
| `/kyc` overview | completion %, status badge, notice, next-action card with Continue button, step list with per-step "pending · n items outstanding", timeline, simulated-verification disclosures |
| `/kyc/personal-details` | name, DOB (18+), email (prefilled from the signed-in account), country-based mobile validation, nationality, residential address; inline `role="alert"` errors |
| `/kyc/identity` | PAN / Passport / Driving licence / Other photo ID (**Aadhaar is not offered or collected**); per-type document-number format checks (PAN upper-cased); upload required before save; "format check only — not verified" copy |
| `/kyc/address` | address fields, postal-code by country, configurable proof-of-address upload |
| `/kyc/bank-details` | holder, bank, account number + confirm, IFSC (11-char format), account type, bank-proof upload; masked preview under the field |
| `/kyc/review` | all sections with Edit links, incomplete-field display, masked account / document / mobile values, declaration + terms checkboxes (placeholder text labelled "pending legal review"), submit gated until all mandatory sections complete and both boxes checked |
| `/kyc/status` | distinct panel for each of the 7 statuses: UNDER_REVIEW (reference, submitted at, "DEMO MODE…" disclosure), ACTION_REQUIRED (reviewer message, affected section, "Correct …" action), REJECTED (reason, resubmission eligibility, next steps), APPROVED (explicit simulated-approval warning), SUBMITTED (queued) |

Submission produces `UNDER_REVIEW`, a mock reference `KYC-YYYYMMDD-XXXX`, a timestamp, version and timeline event. Demo-only reviewer controls (simulate queued / under review / correction / rejection / approval, reset) live in a clearly labelled panel and reach the service through `kycService.demo.*`.

---

## 5. Security settings (M6)

`/settings/security` — overview cards (two-step status, last sign-in, active sessions, password updated), **Change password** (current/new/confirm, strength meter, service-specific failure reasons), **Two-step verification** (setup: synthetic key + fixed demo code, wrong-code rejection with accessible error, enable issues 10 single-use recovery codes with copy/hide; regenerate; disable), **Active sessions** (device/browser/OS/location/IP/signed-in/last-active, "This device" badge, per-session sign-out behind `ConfirmationDialog`, sign-out of other devices), **Security activity** timeline, **Sign out**, and **Simulate session expiry**. Everything is labelled simulated; nothing is sent anywhere.

---

## 6. Mock service architecture

```
src/modules/
  shared/ui/        Button, TextField, PasswordField, SelectField, OtpInput, FieldError, ProgressBar,
                    FormSection, DemoNotice, NoticeBanner, Modal, BrandMark, formStyles (pure JS)
  shared/feedback/  useAppToast (adapter over the existing toast host)
  auth/             constants/authConstants · utils/{authValidation,passwordStrength}
                    services/{authService (= mockAuthService), mockAuthService} · store/useAuthStore
                    components/{SessionBootstrap,RequireAuth,PublicOnlyRoute,AuthLayout,PasswordStrengthMeter}
                    pages/{LoginPage,MfaPage,ForgotPasswordPage,ResetPasswordPage}
  kyc/              constants/kycConstants · utils/{kycValidation,masking,kycProgress,documentPreviews}
                    policy/kycAccessPolicy · services/{kycService (facade), mockKycService} · store/useKycStore
                    components/{KycStatusBadge,KycStepper,KycTimeline,KycSectionCard,DocumentUpload,MockReviewControls,KycLayout}
                    hooks/useSectionDraft · pages/{KycOverviewPage,PersonalDetailsPage,IdentityPage,AddressPage,BankDetailsPage,ReviewPage,StatusPage}
  account-security/ constants/securityConstants · services/{securityService (= mock), mockSecurityService}
                    store/useSecurityStore · hooks/useSecurityOverview
                    components/{SecurityOverviewCards,ChangePasswordCard,MfaCard,ActiveSessionsCard,SecurityActivityTimeline}
                    pages/SecuritySettingsPage
```

Contracts (predictable shapes; every failure is `{ ok:false, code, message }`):

- **authService** — `login → {ok, stage:'mfa_required', challenge, user} | {ok, stage:'authenticated', session, user} | {ok:false, code}`; `verifyMfa`, `verifyRecoveryCode`, `resendMfa`, `cancelChallenge`, `requestPasswordReset → {ok, message, demoToken?}`, `validateResetToken → {ok, valid, email(masked)}`, `resetPassword`, `changePassword → SESSION_NOT_FOUND | INVALID_CURRENT_PASSWORD | WEAK_PASSWORD`, `logout`, `expireSession`, `restoreSession`, `listSessions`, `revokeSession`, `revokeOtherSessions`, `getLastLogin`, `getSecurityActivity`, `getMfaState`, `setMfaEnabled`, `getRecoveryCodes`, `regenerateRecoveryCodes`, `getPasswordUpdatedAt`.
- **kycService** — exactly the ten mandated methods: `getKycProfile`, `savePersonalDetails`, `saveIdentityDetails`, `saveAddressDetails`, `saveBankDetails`, `uploadDocument(file, documentType, {category, onProgress})`, `removeDocument`, `submitKyc({declarations})`, `getKycStatus`, `getKycTimeline`; plus a namespaced `kycService.demo.{applyMockReviewOutcome, resetMockKyc}` for the reviewer simulation. Save responses `{ok, profile} | {ok:false, code:'VALIDATION', errors} | {ok:false, code:'LOCKED'}`; submit `{ok, profile, reference} | {ok:false, code:'INCOMPLETE', incompleteSections, declarationsOk}`.
- **securityService** — `getSecurityOverview`, `changePassword`, `beginMfaSetup`, `confirmMfaSetup`, `disableMfa`, `regenerateRecoveryCodes`, `revealRecoveryCodes` (demo convenience), `revokeSession`, `revokeOtherSessions`, `getActivityTimeline`, `simulateSessionExpiry` (demo), `logout`. It composes the mock auth service so MFA state, sessions and activity are one coherent in-memory world.

All mocks are in-memory and reset on full page reload; simulated latency is confined to the mocks. No fake API endpoints, no network calls, no pretending that local state is server-side.

**Persistence rule**: `localStorage` is never written. `sessionStorage` holds only `algocontrol.auth.mockSession` — `{v, sid, uid, email, iat, exp, idleExp, lat, dev}` — no password, OTP, MFA secret or recovery code. KYC profile, bank details, identity data and document bytes never leave memory; document previews are object URLs created by the upload component and revoked on remove/unmount.

---

## 7. Route integration

`router.jsx` (existing file, minimal change): imports + the public `PublicOnlyRoute` group (4 pages), the protected `RequireAuth` group wrapping the existing `AppShell` with the 7 trading routes **unchanged**, a nested `/kyc` route (`KycLayout` + index + 6 children), `/settings/security`, and the pre-existing `*` → `/`. No duplicate routes. `App.jsx` wraps `AppRouter` with `SessionBootstrap`. Locked KYC statuses redirect step routes to `/kyc/status` from inside `KycLayout`.

---

## 8. State management

Four independent Zustand stores: `useTradingStore` (untouched), `useAuthStore`, `useKycStore`, `useSecurityStore`. The auth store owns `unauthenticated → authenticating → mfa_required → authenticated`, `logging_out`, `session_expired`, idle/absolute timers, and the activity binding (`window.__algoControlAuthActivity`). The KYC store is idempotent (`ensureLoaded`) and keeps `profile, loading, saving, submitting, error`. The security store keeps `overview, mfaSetup, recoveryCodes, saving`. Transient feedback goes through `useAppToast` → the existing toast host; **no auth/KYC state is written into the trading store**. Unit tests assert that logout and expiry leave `killSwitchBanner` / `killDialogOpen` untouched.

---

## 9. Responsive testing

Exact viewports `1440×900`, `1280×800`, `834×1112`, `390×844`, `360×800` × all 8 new protected routes (40 checks each for overflow, ≥44 px targets, heading) + the 4 public routes logged-out (20) + OTP entry and box height at all 5 sizes (10). **205/205 PASS, 0 horizontal overflow anywhere, 0 console errors.** Screenshots: `/tmp/authkyc/shots/m8_*` (overview, personal details, security at all 5 sizes; MFA at all 5 sizes), `m8_mobile_more_sheet_390.png`, `m8_sidebar_account_1440.png`, `m5_kyc_*_390.png`.

Two audit notes (not defects of this ticket): the TopBar brand link ("AC / Algo Control", `py-1`) in the untouched `TopBar.jsx` is shorter than 44 px — pre-existing; the Dashboard "Configure / Manage All / View Logs" links are 27 px — pre-existing Phase-1 page, out of scope.

---

## 10. Functional test results

Unit (`npm test`, `node:test` + Vite SSR loader, 43 tests): auth validation/policy/masking, mock auth (login, MFA attempts/lockout, recovery codes, reset flow, change password, sessions, activity, marker lifecycle), auth store transitions and Kill-Switch neutrality; KYC validation (DOB, phone by country, PAN/IFSC/postal/account, Aadhaar absent), file rules (type+extension+MIME, size, empty), masking, progress/next-action/canSubmit, access policy (all 7 statuses allow trading; locked statuses), adapter contract (exactly 10 methods), mock workflow (gating, reference, version, timeline, all outcomes, resubmission, reset), document metadata/relink/remove, store, no persistence; security service/store, no-secrets-in-storage, navigation additivity.

E2E highlights: M2 (27) — login/MFA/recovery/reset/returnTo/expired-token/storage; KYC (52) — KYC-01…20 incl. required-field, DOB, phone, PAN format + upper-casing, document-required-before-save, synthetic upload, replace/remove, masking in review (account, document, mobile; full number never visible), submit gating before/after declarations, reference, exact "DEMO MODE" disclosure, timeline, locked routes, ACTION_REQUIRED, resubmission count, REJECTED reason/eligibility/next steps, reset, SUBMITTED/UNDER_REVIEW/APPROVED; M6 (28) — SEC-01…10.

---

## 11. Trading regression results

35/35 (Chromium). Behind the new auth barrier: dashboard anchors (₹25,00,000), scheduler tick, all 7 routes render, strategy pause/start, Set Live confirmation, aggregate capital validation, square-off + order cancel confirmations, trade-log filter + CSV export (row count equals filtered rows), risk anchor ₹35,000, Mock Diagnostics, **session expiry → re-login leaves trading intact and never executes or opens the Kill Switch**, Kill Switch requires confirmation, Escape dismisses without executing, executing stops every strategy (errors preserved) and shows the banner, Reset Mock Session clears it without logging out. Hash check: `useTradingStore.js`, `simulationEngine.js`, `financialMath.js`, `riskValidationService.js`, `useMarketSimulation.js`, `loggingService.js`, `tradingDataProvider.js`, `initialMockData.js`, all 7 feature pages, `TopBar.jsx`, `AppShell.jsx`, `KillSwitchDialog.jsx`, `KillSwitchBanner.jsx`, `ConfirmationDialog.jsx`, `ToastNotification.jsx` — **all byte-identical to baseline**.

---

## 12. Changed files

**Modified existing files (6 — all on the approved change-control list; minimal, additive):**

| File | Change | Why a new module could not do it |
|---|---|---|
| `src/app/router.jsx` | imports; public group; `RequireAuth` wrapper; nested `/kyc`; `/settings/security` | Routes can only be registered in the router |
| `src/app/App.jsx` | wrap `AppRouter` with `SessionBootstrap` | Bootstrap must run before any route renders |
| `src/constants/navigation.js` | **add** `ACCOUNT_NAVIGATION` (+2 Lucide imports); `PRIMARY_NAVIGATION` untouched | Nav data is read from this module |
| `src/components/layout/Sidebar.jsx` | **add** Account section, identity block, Sign out button; trading nav markup unchanged | Shell renders nav items itself |
| `src/components/layout/MobileNav.jsx` | **add** Account group + Sign out in the "More" sheet; `isAccountActive` highlight; tab slicing unchanged | Same |
| `package.json` | **add** `"test": "node --test --test-concurrency=1 tests/"` | Script registration |

**New (63 under `src/modules/` + `tests/`)**: listed in §6; tests in `tests/{auth,kyc,account-security}.test.mjs` + `tests/helpers/viteTestHelper.mjs`. No new dependencies. No backend directories.

---

## 13. Known limitations

- Everything is mock-driven and in-memory: a reload re-seeds the auth directory (documented demo credentials), the KYC profile and sessions. There is no backend, SMTP, SMS, TOTP, PAN/Aadhaar/bank/KYC-provider or broker integration.
- MFA "setup" shows a fixed demo code; recovery codes are regenerated on every load and can be re-revealed (a real backend never re-shows them).
- The sessionStorage marker is a demo convenience so a refresh does not log the user out; a real implementation would use secure, httpOnly cookies.
- Firefox and WebKit were unavailable in the container — `NOT TESTED`.
- Pre-existing shell a11y gaps (TopBar brand link <44 px; Dashboard quick links 27 px) are out of scope and unchanged.
- Document preview URLs are component-scoped (revoked on remove/unmount); a replaced document re-links its section, which is correct but only exercised by unit + E2E, not by manual QA.

---

## 14. Backend integration requirements

1. Implement `authService`, `kycService` and `securityService` against the documented contracts (same method names, same response shapes, same error codes) and swap the single binding line in each `services/*Service.js`.
2. Server-side: secure session cookies (httpOnly, SameSite, Secure), CSRF protection, real password hashing, rate limiting, TOTP verification, single-use recovery codes stored hashed, reset tokens single-use with expiry, email/SMS delivery.
3. KYC: document upload to secure storage (never through the frontend state), real validation, provider/broker verification, server-driven status transitions and timeline; remove `kycService.demo.*` and `MockReviewControls`.
4. Keep `sanitizeReturnTo` semantics server-side too; never trust client `returnTo`.
5. Persist nothing sensitive client-side; the current mock marker must not survive into production.

---

## 15. Outstanding risks

- Status semantics that exist only in the mock (e.g. `SUBMITTED` queued state) must be confirmed against the real provider's state machine.
- The access policy currently allows trading for every KYC status by design (demo). Production policy (e.g. block live trading until APPROVED) must be configured in `kycAccessPolicy.js` — one place — and must never touch strategy state, positions, orders or the Kill Switch.
- Accessibility was audited mechanically (targets, roles, labels, alerts); a full screen-reader pass with real AT is still recommended.
- Cross-browser layout is verified only in Chromium.

---

## 16. Final acceptance decision

| ID | Criterion | Result |
|---|---|---|
| AUTH-01 | Login with validation, generic errors, demo hint | PASS |
| AUTH-02 | Route guards (protected → login with returnTo; public-only → app) | PASS |
| AUTH-03 | MFA (OTP, attempts, lockout, resend, recovery fallback, no-challenge) | PASS |
| AUTH-04 | Password policy + strength meter + change-password rules | PASS |
| AUTH-05 | Forgot/reset (demo token, expired/invalid/missing, login with new password) | PASS |
| AUTH-06 | Change password (current, policy, timestamp) | PASS |
| AUTH-07 | Sessions, revocation, last login, activity | PASS |
| AUTH-08 | Session bootstrap, marker without secrets, idle/absolute expiry | PASS |
| AUTH-09 | Store lifecycle incl. logout/expiry never touching trading or Kill Switch | PASS |
| AUTH-10 | No secrets in storage; no public signup | PASS |
| KYC-01 | Overview: progress, status, next action, continue, timeline, disclosure | PASS |
| KYC-02 | Personal details validation (required/DOB/email/phone) | PASS |
| KYC-03 | Identity selector without Aadhaar; document-number checks | PASS |
| KYC-04 | Upload format+size validation, progress, preview, replace/remove, errors | PASS |
| KYC-05 | Address + postal + configurable proof | PASS |
| KYC-06/08 | Address/bank proof upload (simulated, synthetic) | PASS |
| KYC-07 | Bank: account confirm, IFSC format, account type | PASS |
| KYC-09 | Masking in review/summaries; full values never shown | PASS |
| KYC-10 | Submit gated on sections + declarations + terms (placeholder legal text) | PASS |
| KYC-11 | Submission → UNDER_REVIEW, reference, timestamp, confirmation | PASS |
| KYC-12 | SUBMITTED (queued) state | PASS |
| KYC-13 | APPROVED state with simulated warning | PASS |
| KYC-14 | REJECTED: reason, eligibility, next steps | PASS |
| KYC-15 | ACTION_REQUIRED: message, section, correction action | PASS |
| KYC-16 | Resubmission (count, version, new reference, editable review) | PASS |
| KYC-17 | Timeline events | PASS |
| KYC-18 | Masked previews | PASS |
| KYC-19 | Exact "DEMO MODE…" disclosure | PASS |
| KYC-20 | No identity/bank data in storage | PASS |
| INT-01…10 | Existing modules, scheduler, routes, nav, Kill Switch, unchanged financial calcs | PASS |
| QA-01 | Build | PASS |
| QA-02 | No new console errors (5 suites) | PASS |
| QA-03 | No horizontal overflow, all 5 viewports | PASS |
| QA-04 | ≥44 px targets on all new routes (new UI) | PASS |
| QA-05 | Existing trading flows regression | PASS |
| QA-06 | New auth tests | PASS (21 unit + 27 E2E) |
| QA-07 | New KYC tests | PASS (14 unit + 52 E2E) |
| QA-08 | Changed-file inventory | PASS (§12) |
| — | Firefox / WebKit | **NOT TESTED** (unavailable) |
| — | Real screen-reader pass | **PARTIAL** (mechanical a11y audit only) |

**Decision: APPROVED** as the frontend deliverable for AUTH-001, with the explicit understanding that authentication, verification and security controls are simulated by frontend mocks and that backend integration (§14) is a separate, subsequent phase.
