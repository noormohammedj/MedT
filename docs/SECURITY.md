# medT pilot: data, privacy and security notes

This document describes what the pilot does today and what is still missing. It is **not** a compliance statement. medT has not been reviewed against any regulation. A legal and privacy review is required before any real patient data is collected.

## Data model

| Entity | Fields | Sensitivity | Where it lives |
| --- | --- | --- | --- |
| Hospital, Doctor, PriceRange, Service, Accreditation | Public listing content with `source` labels and verification metadata | Public | Shared seed (fictional), API |
| Review | Display name, country, rating, text, visit month, specialty, `visitConfirmed`, `moderation` | Public after moderation; may contain health hints | API store |
| Inquiry | Owner id, channel, status, contact details (name, email, phone, country, language, contact method, time zone), specialty, destination, hospital ids, travel timeframe, trip help requested (stay, pickup, visa letter, interpreter), **inquiry text**, consent record, confirmed appointment/travel, coordinator contact, timeline | **Sensitive**: contact details plus a health-related question | API store (memory). Demo app: memory only |
| PatientConsent | Three booleans, consent text version, timestamp | Legal record | Embedded in inquiry |
| BrokerRecordedConsent | Attestation, method, obtained-at, text version | Legal record | Embedded in inquiry |
| TimelineEvent | Actor id, role, display label, status change, short operational note | Low; notes must stay non-clinical | Embedded in inquiry |
| AuditEvent | Actor id and role, action, resource id, metadata (ids, statuses, consent flags) | Low; **no names, contact details or inquiry text** (tested) | API store (append-only in memory) |
| Saved hospitals | Hospital ids | Low, but reveals interest in a specialty | Device secure storage (demo) or API |
| Session token | Opaque user id and role, expiry, HMAC signature | Credential | Device secure storage (Keychain/Keystore) |

Not collected in the pilot: medical records, test results, diagnoses, passport numbers, dates of birth, payment details, precise location.

## Data minimisation and consent

- Each requested field shows why it is asked.
- The inquiry text is limited to 800 characters, and the UI asks patients not to include records or detailed history.
- Patients give three explicit consents, naming the hospitals that will receive their details. Coordinator access is a separate, optional consent; without it, the API returns a redacted coordinator view (no contact details or inquiry text).
- Brokers must record that the patient consented, how, and when, before saving even a draft.
- A consent text version is stored with each consent so the wording in force can be reproduced.
- Audit events are written for consent, sharing, status changes, sign-in, review submission and review reports.

## Retention and deletion (assumptions to confirm)

The pilot keeps everything in memory, so data is lost on restart. Proposed defaults for a real pilot, subject to legal review:

- Inquiries closed without a visit: delete contact details and inquiry text 90 days after closing; keep the de-identified status history.
- Inquiries with a completed visit: retain for the period required by partner contracts, then delete.
- Audit events: retain 2 years, ids only.
- Patients can withdraw an inquiry at any time; a "delete my data" request must also be supported and propagated to hospitals that received the inquiry.
- Device: tokens and saved hospital ids only, removed on sign-out.

## Controls in place

- **Authorization on every protected route**, server-side: role checks plus ownership/tenant checks (`apps/api/src/policies.ts`). Unknown and not-yours both return 404 so ids cannot be probed. Status transitions are limited per role (`packages/shared/src/status.ts`); only coordinators can mark a visit completed.
- **Validation** with shared Zod schemas on the API (authoritative) and in the app (UX).
- **Rate limiting**: global 300/min; inquiry creation, reviews and reports 10/hour; demo sign-in 20/15 min.
- **Safe errors**: generic messages for 5xx; validation errors return field messages only.
- **Logging**: request logs contain method, path (no query string), status and timing. Authorization and cookie headers are redacted; bodies are never logged. A test asserts inquiry text, email, phone and token are absent from logs.
- **Transport**: the app refuses non-HTTPS API URLs except localhost in development. With `NODE_ENV=production`, the API rejects non-HTTPS requests (behind a TLS-terminating proxy with `trustProxy`). Helmet sets security headers. Body size is capped at 32 KB.
- **Secrets**: none in source. `.env` files are git-ignored; only `.env.example` files with placeholders are committed. Demo auth is refused in production config.
- **Device storage**: tokens in `expo-secure-store` with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. Inquiry details are never written to device storage (tested). There is no analytics or crash reporting SDK in the pilot.

## Threat-sensitive areas

1. **Inquiry text**: free text can contain health details despite guidance. Treat as special-category data end to end (encryption at rest, field-level access, no logging, no analytics).
2. **Broker accounts**: a compromised broker account exposes their leads. Needs MFA, device binding, anomaly detection, and fast revocation.
3. **Hospital staff access**: must be scoped to their hospital and to inquiries actually shared with them; staff onboarding needs verification.
4. **Consent integrity**: broker-attested consent can be false. Require evidence upload or a patient-side confirmation link before sharing with hospitals.
5. **Reviews**: can leak personal or health data, or make medical claims. Moderation before publishing, reporting, and takedown workflow.
6. **Verification badges**: must reflect a real, documented process with dates; never show fictional data as verified (demo listings are labelled "(demo)").
7. **Commission/referral**: must not influence ranking or advice; terms must be written and disclosed. The pilot computes no payouts.
8. **Listings admin**: an admin account can hide any hospital from patients. Needs staff SSO with MFA, least-privilege roles (reviewer vs approver), two-person approval for removals, and alerting on bulk changes. Admins never get inquiry access (enforced in `canAccessInquiry`). Listing notes are free text; keep them free of patient details. Audit events hold codes only.
9. **Pilot email sign-in**: anyone can type any email and get that demo account. Must be replaced with OIDC or a one-time code before any real data.
10. **Cross-border transfer**: data flows from SG/MY/ID to India; requires lawful basis and contracts.

## Remaining work before real patient data

- [ ] Legal and privacy review: Singapore PDPA, Malaysia PDPA, Indonesia PDP Law, India DPDP Act, cross-border transfer terms, medical advertising rules, broker/referral regulations in each market.
- [ ] Privacy notice, terms of use, consent wording reviewed by counsel; versioned and localised.
- [ ] Replace demo auth with an identity provider (OIDC + PKCE on mobile), MFA for brokers, coordinators and hospital staff, session revocation, short-lived access tokens with refresh rotation.
- [ ] Persistent database with encryption at rest, field-level encryption for contact details and inquiry text, backups, row-level ownership checks, and automated retention/deletion jobs.
- [ ] Data subject requests (access, correction, deletion) and propagation to hospitals.
- [ ] Coordinator and hospital-staff consoles with the same authorization model; secure messaging instead of email/phone.
- [ ] If medical records are ever needed: a justified, audited, encrypted upload flow with malware scanning and expiry, not part of this pilot.
- [ ] Real hospital onboarding: documented verification process, evidence storage, re-verification schedule.
- [ ] Review moderation tooling and SLA.
- [ ] Observability without PII (structured logs, metrics, alerting), WAF, dependency and secret scanning in CI, penetration test, incident response plan.
- [ ] Mobile hardening: certificate pinning decision, jailbreak/root policy, screenshot protection on sensitive screens, app attestation.
- [ ] Licensed imagery with recorded licences; remove all fictional seed data from production builds.
