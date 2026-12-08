/**
 * DEMO SERVICE: in-app implementation of MedtRepository using fictional data.
 *
 * - No network calls. Inquiries live in memory only and vanish when the app
 *   restarts, so no inquiry text or contact details are written to the device.
 * - Uses the same shared validation and lifecycle rules as the API, including
 *   ownership checks, so behaviour matches when switching to the real API.
 * - Replace by setting EXPO_PUBLIC_DATA_SOURCE=api.
 */
import {
  applyListingChange,
  changeStatus,
  computeListingSignals,
  createDemoListings,
  demoEmailSignInSchema,
  isPubliclyListed,
  ListingError,
  listingChangeSchema,
  noteDelistedHospital,
  patientProfileSchema,
  type AdminHospitalRow,
  type ContactDetails,
  CITIES,
  consultationRequestSchema,
  createCounterIds,
  createPatientInquiry,
  DEFAULT_REQUEST_EXPECTATIONS,
  DEMO_HOSPITALS,
  DEMO_REVIEWS,
  fieldErrors,
  LifecycleError,
  reviewSubmissionSchema,
  searchHospitals,
  SPECIALTIES,
  statusChangeSchema,
  toSummary,
  type Actor,
  type ClosedReason,
  type Inquiry,
  type InquiryStatus,
  type Role,
} from '@medt/shared';
import { z } from 'zod';
import { demoControls } from '@/state/DemoControls';
import { RepositoryError } from './errors';
import type { DemoPersona, DemoSimulator, MedtRepository, Session } from './repository';
import { secureStorage, STORAGE_KEYS } from './secureStorage';

const PERSONAS: Record<DemoPersona, Session> = {
  patient: { userId: 'usr_demo_patient', role: 'patient', displayName: 'Demo patient' },
  admin: { userId: 'usr_demo_admin', role: 'admin', displayName: 'MedT listings team (demo)' },
};

const ROLE_LABEL: Record<Role, string> = {
  patient: 'You',
  broker: 'Partner',
  coordinator: 'MedT coordinator (demo)',
  hospital_staff: 'Hospital international desk (demo)',
  admin: 'MedT listings team (demo)',
};

export interface DemoRepositoryOptions {
  latencyMs?: number;
}

export function createDemoRepository({ latencyMs = 350 }: DemoRepositoryOptions = {}): MedtRepository & DemoSimulator {
  const inquiries = new Map<string, Inquiry>();
  const listings = createDemoListings(DEMO_HOSPITALS);
  // Profiles live in memory only in the demo; the API keeps them server-side.
  const profiles = new Map<string, ContactDetails>();
  const isListed = (id: string) => isPubliclyListed(listings.get(id));
  const adminRow = (id: string): AdminHospitalRow => {
    const hospital = DEMO_HOSPITALS.find((h) => h.id === id);
    const listing = listings.get(id);
    if (!hospital || !listing) throw new RepositoryError('not_found', 'Not found.');
    const open = [...inquiries.values()].filter((i) => i.hospitalIds.includes(id) && i.status !== 'closed' && i.status !== 'draft').length;
    return {
      hospital: { id: hospital.id, name: hospital.name, cityId: hospital.cityId, specialtyIds: hospital.specialtyIds, isDemo: hospital.isDemo },
      listing,
      // Demo: review reports are not stored, so the count is 0 here; the API counts them.
      signals: computeListingSignals(hospital, DEMO_REVIEWS, 0, open),
    };
  };
  const ids = createCounterIds(4200);
  let session: Session | null = null;
  let sessionLoaded = false;

  async function io<T>(work: () => T | Promise<T>, { send = false } = {}): Promise<T> {
    await new Promise((r) => setTimeout(r, latencyMs));
    if (send && demoControls.get().simulateOffline) {
      throw new RepositoryError('offline', 'You are offline.');
    }
    if (demoControls.consumeFailure()) {
      throw new RepositoryError('network', 'Simulated connection failure (demo control).');
    }
    try {
      return await work();
    } catch (error) {
      if (error instanceof z.ZodError) throw new RepositoryError('validation', 'Some details need attention.', fieldErrors(error));
      if (error instanceof ListingError) throw new RepositoryError('conflict', error.message);
      if (error instanceof LifecycleError) throw new RepositoryError(error.code === 'forbidden' ? 'forbidden' : 'conflict', error.message);
      throw error;
    }
  }

  async function loadSession() {
    if (sessionLoaded) return session;
    const raw = await secureStorage.get(STORAGE_KEYS.session);
    session = raw ? (JSON.parse(raw) as Session) : null;
    sessionLoaded = true;
    return session;
  }

  async function requireSession(role: Role): Promise<Session> {
    const s = await loadSession();
    if (!s) throw new RepositoryError('unauthorized', 'Please sign in.');
    if (s.role !== role) throw new RepositoryError('forbidden', 'This account cannot do that.');
    return s;
  }

  const actorFor = (s: Session): Actor => ({ id: s.userId, role: s.role, displayLabel: ROLE_LABEL[s.role] });

  function ownInquiry(s: Session, id: string): Inquiry {
    const inquiry = inquiries.get(id);
    if (!inquiry || inquiry.ownerId !== s.userId) throw new RepositoryError('not_found', 'Not found.');
    return inquiry;
  }

  const coordinator: Actor = { id: 'usr_demo_coordinator', role: 'coordinator', displayLabel: ROLE_LABEL.coordinator };
  const hospitalDesk: Actor = { id: 'usr_demo_staff', role: 'hospital_staff', displayLabel: ROLE_LABEL.hospital_staff };

  return {
    mode: 'demo',

    getReference: () => io(() => ({ specialties: SPECIALTIES, cities: CITIES })),
    searchHospitals: (query) => io(() => searchHospitals(DEMO_HOSPITALS.filter((h) => isListed(h.id)), query)),
    getHospital: (id) =>
      io(() => {
        const hospital = DEMO_HOSPITALS.find((h) => h.id === id);
        if (!hospital || !isListed(id)) throw new RepositoryError('not_found', 'Not found.');
        return { hospital, reviews: DEMO_REVIEWS.filter((r) => r.hospitalId === id && r.moderation === 'published') };
      }),
    getRequestExpectations: () => io(() => DEFAULT_REQUEST_EXPECTATIONS),

    getSession: () => loadSession(),
    async signIn(persona) {
      session = PERSONAS[persona];
      sessionLoaded = true;
      await secureStorage.set(STORAGE_KEYS.session, JSON.stringify(session));
      return session;
    },
    signInWithEmail: (email) =>
      io(async () => {
        const parsed = demoEmailSignInSchema.parse({ email });
        // DEMO: stable opaque id from the email. No code is sent; not real authentication.
        session = { userId: `usr_p_${simpleHash(parsed.email)}`, role: 'patient', displayName: parsed.email };
        sessionLoaded = true;
        await secureStorage.set(STORAGE_KEYS.session, JSON.stringify(session));
        return session;
      }),
    async signOut() {
      session = null;
      await secureStorage.remove(STORAGE_KEYS.session);
    },

    async getSavedHospitalIds() {
      const raw = await secureStorage.get(STORAGE_KEYS.saved);
      return raw ? (JSON.parse(raw) as string[]) : [];
    },
    async setSavedHospitalIds(hospitalIds) {
      const valid = [...new Set(hospitalIds)].filter((id) => isListed(id));
      await secureStorage.set(STORAGE_KEYS.saved, JSON.stringify(valid));
      return valid;
    },

    getMyProfile: () =>
      io(async () => {
        const s = await requireSession('patient');
        return profiles.get(s.userId) ?? null;
      }),
    saveMyProfile: (input) =>
      io(
        async () => {
          const s = await requireSession('patient');
          const profile = patientProfileSchema.parse(input);
          profiles.set(s.userId, profile);
          return profile;
        },
        { send: true },
      ),

    submitConsultationRequest: (input) =>
      io(
        async () => {
          const s = await requireSession('patient');
          const parsed = consultationRequestSchema.parse(input);
          if (parsed.hospitalIds.some((id) => !isListed(id))) throw new RepositoryError('validation', 'One of the selected hospitals is no longer available.');
          const { inquiry } = createPatientInquiry(parsed, actorFor(s), ids);
          const withContact: Inquiry = { ...inquiry, coordinatorContact: demoCoordinatorContact() };
          inquiries.set(inquiry.id, withContact);
          return withContact;
        },
        { send: true },
      ),
    listMyInquiries: () =>
      io(async () => {
        const s = await requireSession('patient');
        return [...inquiries.values()].filter((i) => i.ownerId === s.userId).sort(byUpdated).map(toSummary);
      }),
    getInquiry: (id) =>
      io(async () => {
        const s = await loadSession();
        if (!s) throw new RepositoryError('unauthorized', 'Please sign in.');
        return ownInquiry(s, id);
      }),
    changeInquiryStatus: (id, change) =>
      io(
        async () => {
          const s = await loadSession();
          if (!s) throw new RepositoryError('unauthorized', 'Please sign in.');
          const parsed = statusChangeSchema.parse(change);
          const { inquiry } = changeStatus(
            ownInquiry(s, id),
            { toStatus: parsed.toStatus as InquiryStatus, closedReason: parsed.closedReason as ClosedReason | undefined, note: parsed.note },
            actorFor(s),
            ids,
          );
          inquiries.set(id, inquiry);
          return inquiry;
        },
        { send: true },
      ),

    submitReview: (input) =>
      io(
        async () => {
          const s = await requireSession('patient');
          const parsed = reviewSubmissionSchema.parse(input);
          const inquiry = ownInquiry(s, parsed.inquiryId);
          if (inquiry.status !== 'closed' || inquiry.closedReason !== 'visit_completed') {
            throw new RepositoryError('conflict', 'Reviews open after a coordinator confirms your visit is complete.');
          }
          return { id: ids.next('rev'), moderation: 'pending' };
        },
        { send: true },
      ),
    reportReview: () => io(() => undefined, { send: true }),

    adminListHospitals: () =>
      io(async () => {
        await requireSession('admin');
        return DEMO_HOSPITALS.map((h) => adminRow(h.id));
      }),
    adminGetHospital: (id) =>
      io(async () => {
        await requireSession('admin');
        return { ...adminRow(id), reviews: DEMO_REVIEWS.filter((r) => r.hospitalId === id && r.moderation === 'published') };
      }),
    adminChangeListing: (id, input) =>
      io(
        async () => {
          const s = await requireSession('admin');
          const hospital = DEMO_HOSPITALS.find((h) => h.id === id);
          const current = listings.get(id);
          if (!hospital || !current) throw new RepositoryError('not_found', 'Not found.');
          const { listing } = applyListingChange(current, listingChangeSchema.parse(input), actorFor(s), ids);
          listings.set(id, listing);
          if (listing.status === 'suspended' || listing.status === 'removed') {
            for (const inquiry of inquiries.values()) {
              const next = noteDelistedHospital(inquiry, hospital, ids);
              if (next) inquiries.set(next.id, next);
            }
          }
          return adminRow(id);
        },
        { send: true },
      ),

    /**
     * DEMO CONTROL: plays the coordinator/hospital side one step at a time so
     * the journey screens can be reviewed. Never present in API mode.
     */
    simulateHospitalProgress: (id) =>
      io(async () => {
        const s = await loadSession();
        if (!s) throw new RepositoryError('unauthorized', 'Please sign in.');
        let inquiry = ownInquiry(s, id);
        const step = (to: InquiryStatus, actor: Actor, extra: { note?: string; closedReason?: ClosedReason } = {}) => {
          inquiry = changeStatus(inquiry, { toStatus: to, ...extra }, actor, ids).inquiry;
        };
        switch (inquiry.status) {
          case 'submitted':
          case 'more_info_requested':
            step('awaiting_hospital_response', coordinator, { note: 'Shared with the hospital international desk.' });
            break;
          case 'awaiting_hospital_response':
            step('consultation_proposed', hospitalDesk, { note: 'Video consultation offered. Please choose a time with your coordinator.' });
            break;
          case 'consultation_proposed':
            step('patient_decision_pending', coordinator, { note: 'Proposed times sent to the patient.' });
            break;
          case 'patient_decision_pending': {
            if (!inquiry.confirmedAppointment) {
              const hospitalId = inquiry.hospitalIds[0] ?? 'demo-h1';
              const now = new Date().toISOString();
              const starts = new Date(Date.now() + 10 * 86_400_000);
              starts.setUTCHours(4, 30, 0, 0); // 10:00 IST
              inquiry = {
                ...inquiry,
                confirmedAppointment: { hospitalId, startsAt: starts.toISOString(), timeZone: 'Asia/Kolkata', kind: 'video_consultation', confirmedBy: 'coordinator', confirmedAt: now },
                confirmedTravel: [{ kind: 'visa_letter', summary: 'Hospital will email a visa invitation letter (demo).', confirmedAt: now }],
                updatedAt: now,
                timeline: [...inquiry.timeline, { id: ids.next('evt'), at: now, actor: { id: coordinator.id, role: 'coordinator', displayLabel: coordinator.displayLabel }, type: 'note', note: 'Video consultation time confirmed by the patient and hospital.' }],
              };
            } else {
              step('closed', coordinator, { closedReason: 'visit_completed', note: 'Visit completed.' });
            }
            break;
          }
          default:
            throw new RepositoryError('conflict', 'Nothing to simulate for this status.');
        }
        inquiries.set(id, inquiry);
        return inquiry;
      }),
  };
}

function simpleHash(value: string): string {
  let h = 5381;
  for (let i = 0; i < value.length; i++) h = (h * 33) ^ value.charCodeAt(i);
  return (h >>> 0).toString(36);
}

function byUpdated(a: Inquiry, b: Inquiry) {
  return b.updatedAt.localeCompare(a.updatedAt);
}

function demoCoordinatorContact() {
  return {
    name: 'MedT coordinator desk (demo)',
    email: DEFAULT_REQUEST_EXPECTATIONS.coordinatorEmail,
    phone: DEFAULT_REQUEST_EXPECTATIONS.coordinatorPhone,
    hours: `${DEFAULT_REQUEST_EXPECTATIONS.coordinatorHours} (India time)`,
  };
}
