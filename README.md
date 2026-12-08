# medT pilot

medT is a consumer app for people planning medical travel to India, in the way travellers use a hotel or flight booking app. Patients from Singapore, Malaysia, Indonesia and other markets use it to compare Indian hospitals and indicative prices, see what a trip might involve (care, a stay near the hospital, airport pickup, a medical visa letter), send one consented inquiry, and follow their journey. The mobile app is patient-only.

> **Partner portal (future, not in the app).** The API and shared rules still include a `broker` role with server-side isolation tests (`/v1/broker/*`). It is kept as the base for a possible web portal for care agents and hospital partners. No broker screens ship in the mobile app.

> **Pilot status.** All hospitals, doctors, prices, accreditations and reviews are **fictional demo data**. Storage is in memory, sign-in uses demo accounts, and nothing has had legal, privacy or clinical review. Do not use real patient data. See [docs/SECURITY.md](docs/SECURITY.md).

medT does not diagnose, recommend treatment or promise outcomes. A consultation request is an inquiry, not an appointment, treatment plan or booking.

## Repository layout

```
apps/
  mobile/     Expo (React Native + TypeScript) app for iOS and Android, Expo Router
  api/        Small Node.js + TypeScript API (Fastify): auth, roles, inquiries, audit events
packages/
  shared/     Contracts used by both: domain types, Zod schemas, inquiry status rules,
              search, currency helpers and the fictional demo seed
docs/
  SECURITY.md Data model, retention, threat-sensitive areas, remaining security work
```

npm workspaces, Node 20.19+ (tested on Node 22).

### Why this shape

- **Expo + Expo Router**: the React Native team's recommended way to start a new app; file-based routes in `apps/mobile/src/app`, native stack and tab navigation, EAS for builds. Expo SDK 58 / React Native 0.88.
- **A small API exists** because the rules that matter (patients only see their own inquiries, future partners only see their own leads, hospital staff only see inquiries shared with their hospital, consent before sharing, audit history) must be enforced server-side. Hiding a screen is not authorization.
- **Shared package** so validation and the inquiry lifecycle are defined once. The app uses them for instant feedback; the API re-validates and is authoritative.
- **Repository interface in the app** (`apps/mobile/src/data/repository.ts`) with two implementations: an in-app **demo service** (fictional data, no network, clearly labelled) and an **HTTP client** for the API. Screens only depend on the interface, so the demo service can be removed without touching UI.

## Setup

```bash
npm install
```

### Run the app (demo mode, no backend needed)

```bash
cp apps/mobile/.env.example apps/mobile/.env.local   # optional; demo is the default
npm run mobile:start                                  # then press i / a, or scan with a dev build
```

The app uses `expo-secure-store` and `@react-native-community/netinfo`. If your Expo Go version does not include a module, use a development build (`npx expo run:ios|android` or EAS).

### Run against the API

```bash
cp apps/api/.env.example apps/api/.env        # set AUTH_TOKEN_SECRET to a long random value
npm run api:dev                               # http://127.0.0.1:4000
# apps/mobile/.env.local
EXPO_PUBLIC_DATA_SOURCE=api
EXPO_PUBLIC_API_URL=http://localhost:4000     # Android emulator: http://10.0.2.2:4000
```

The app refuses non-HTTPS API URLs except localhost in development. `EXPO_PUBLIC_*` values are bundled into the app, so never put secrets there.

### Configuration

| Variable | Where | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_DATA_SOURCE` | mobile | `demo` (default) or `api` |
| `EXPO_PUBLIC_API_URL` | mobile | API base URL, `https://` required outside local dev |
| `AUTH_TOKEN_SECRET` | api | HMAC secret for pilot tokens (min 32 chars). Never commit. |
| `DEMO_AUTH_ENABLED` | api | Enables demo personas. Refused when `NODE_ENV=production`. |
| `TOKEN_TTL_MINUTES`, `HOST`, `PORT`, `NODE_ENV` | api | Standard server settings |

Configurable content: the post-request response window, coordinator hours and contact, and "what happens next" steps live in `DEFAULT_REQUEST_EXPECTATIONS`; broker referral terms in `DEFAULT_REFERRAL_TERMS` (both in `packages/shared/src/demo/seed.ts`, served by `/v1/content/request-expectations` and `/v1/broker/referral-terms`). Move them to an admin-managed store before a real pilot.

## Checks

```bash
npm run check        # typecheck + lint + tests in every workspace
```

| Command | What it covers |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` in api, mobile, shared |
| `npm run lint` | `expo lint` (eslint-config-expo, including react-hooks rules) in mobile |
| `npm test -w @medt/shared` | Vitest: schemas (consent, phone, email, limits, trip help), lifecycle and role transitions, listing transitions and signals, audit has no PII, search |
| `npm test -w @medt/api` | Vitest + `fastify.inject`: auth, wrong-role 403, broker isolation (list, read, status by id), consent required, rate limit, audit events, logs contain no inquiry text/contact/token, coordinator redaction, review gating, admin-only listing changes (every other role gets 403), unlisted hospitals hidden and refused, delisting notes on open inquiries, per-email accounts and profiles |
| `npm test -w @medt/mobile` | Jest (jest-expo) + React Native Testing Library: consultation form consent gating, validation, trip help, offline and error states; demo service isolation and that nothing sensitive is written to device storage; HTTPS URL rule |
| `npx expo export --platform android` (in `apps/mobile`) | Metro bundles the whole app |

An end-to-end happy path for native is in `apps/mobile/e2e/patient-happy-path.yaml` (Maestro). It needs a simulator and a dev build, so it is not run in CI yet. The patient flow was exercised in a browser against the web export during development.

## Demo flow

1. **Explore**: choose a specialty, city and travel timeframe, or tap a specialty tile. A banner marks all data as fictional.
2. **Results**: sort (recommended is explained and not paid), filter by verification, facilities, language and indicative budget. Cards show verification, review count, hospital-reported reply time, the indicative range in INR plus an estimate in your currency, and what is **not** included.
3. **Hospital profile**: a **Plan your trip** card (care from-price, typical stay per night near the hospital, airport pickup from the nearest airport, whether the hospital issues a medical visa letter; all labelled as demo planning estimates, not quotes), overview, location, specialties, doctors, facilities, accreditations (checked vs hospital-reported), coordination services (who provides them), price ranges with includes / excludes / unknowns, and patient reviews with report action. Every block carries a source label: Hospital-provided, MedT coordination, Patient review or Estimate.
4. **Ask for a consultation**: contact details with a reason for each field, country code phone entry, language, time zone, up to 3 hospitals or coordinator help, optional **trip help** (stay near the hospital, airport pickup, medical visa letter, interpreter; requests only, nothing booked), short question (no records). Three explicit consent statements naming the hospitals; Send stays disabled until consent is given.
5. **Confirmation**: reference, "no appointment has been booked", configurable next steps and response window, coordinator contact in IST and your time zone.
6. **My journey**: status with plain-language meaning and next step; appointments and travel appear only once confirmed; timeline of who changed what and when; withdraw. In demo mode, a labelled **demo control** simulates the hospital/coordinator side.
7. **Review**: after a coordinator marks the visit completed, the patient can submit a review, which goes to moderation.

8. **Sign in and profile** (Account → Sign in or create an account): pilot email sign-in (no password or code yet; each email gets its own demo account), then a profile with the same contact fields as an inquiry. A saved profile fills in the inquiry form. The profile lives on the server (memory in demo mode), never in plain device storage.
9. **MedT listings admin** (Sign in → "Sign in as listings team (demo)", or Account → Open listings admin): a review queue of hospitals that applied, plus listed, suspended and removed hospitals. Each hospital shows performance signals (average rating, low ratings, review reports, reply time, open inquiries, verification, stale prices) as warnings, never automatic decisions. The team can approve, decline, suspend, reinstate or remove (final) with a required reason and note. Only `listed` hospitals appear to patients; suspending or removing hides the hospital and refuses new inquiries straight away, and patients with open inquiries get a timeline note that a coordinator will follow up. Nothing already agreed is cancelled by MedT.

Demo controls on the Account tab simulate offline mode and a failed request to show those states.

## Design system

`apps/mobile/src/theme/tokens.ts` defines colour (original MedT violet primary, orange call-to-action, cool grey surfaces; text and buttons meet WCAG AA contrast), spacing, radii, typography and a 48 pt minimum touch target. Components in `apps/mobile/src/components`: `AppText`, `Button`, `Card`, `Chip`/`ChipGroup` (radio semantics), `TextField` (with "why we ask"), `PhoneField`, `Checkbox`, `StatusPill`, `SourceLabel`, `VerificationBadge`, `PriceRangeCard`, `HospitalCard` (image-led, rating badge, facility tags, bold indicative price), `RatingBadge`, `Tag`, `SelectSheet` (bottom-sheet picker), `Timeline`, loading/empty/error/notice states, `OfflineBanner`, `DemoBanner`. Text respects OS font scaling; skeleton animation stops when the OS requests reduced motion. Imagery uses neutral placeholders; `ImageAsset` requires licence and credit fields for any real photo. The layout follows common travel-marketplace patterns (colour header with search card, carousels, sticky price and call-to-action bar) but uses its own palette, wording and placeholders. No Agoda (or other brand) code, text, colours or assets are used.

## API overview

| Method & path | Who |
| --- | --- |
| `GET /v1/health`, `/v1/reference`, `/v1/hospitals`, `/v1/hospitals/:id`, `/v1/content/request-expectations` | public |
| `POST /v1/auth/demo-sign-in`, `POST /v1/auth/demo-email-sign-in` | demo only, rate limited |
| `GET/PUT /v1/patient/profile`, `POST/GET /v1/patient/inquiries`, `GET/PUT /v1/patient/saved-hospitals`, `POST /v1/patient/reviews` | patient (own data) |
| `GET/POST /v1/broker/inquiries`, `GET /v1/broker/referral-terms` | broker (own leads). API only, for a future partner portal; not used by the app |
| `GET /v1/staff/inquiries`, `POST /v1/staff/inquiries/:id/appointment` | coordinator, hospital staff (scoped) |
| `GET /v1/inquiries/:id`, `POST /v1/inquiries/:id/status` | owner or authorised staff; role-based transitions |
| `POST /v1/reviews/:id/report` | any signed-in user |
| `GET /v1/admin/hospitals`, `GET /v1/admin/hospitals/:id`, `POST /v1/admin/hospitals/:id/listing` | admin (MedT listings team) only; audited; cannot read patient inquiries |

## Known limitations

- In-memory storage on the API; demo inquiries in the app vanish on restart (by design, so no inquiry text is stored on the device).
- Demo sign-in only. No real identity provider, MFA, account recovery or patient verification.
- Exchange rates are fixed demo values.
- Coordinator and hospital-staff screens are not built; their actions are API-only (and simulated in the demo).
- No push notifications, messaging thread, document upload, or payments.
- English UI only; the language preference is passed to hospitals but the app is not yet localised.
- Web build works for review but is not a supported target (no secure storage on web; session is memory-only).
- App icon and splash are still the Expo template placeholders; a medT icon set is needed before store builds.

## What remains before a real pilot

See the full list in [docs/SECURITY.md](docs/SECURITY.md#remaining-work-before-real-patient-data). In short: legal/privacy review (PDPA Singapore and Malaysia, Indonesia PDP Law, India DPDP Act, cross-border transfer), real identity and MFA, encrypted persistent database with retention jobs, hospital and broker onboarding with signed partner terms, real verification process, content moderation tooling, coordinator/hospital consoles, monitoring without PII, penetration test, and real licensed imagery.
