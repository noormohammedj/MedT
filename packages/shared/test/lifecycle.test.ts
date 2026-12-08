import { describe, expect, it } from 'vitest';
import {
  canRoleTransition,
  changeStatus,
  consultationRequestSchema,
  CONSENT_TEXT_VERSION,
  createCounterIds,
  createPatientInquiry,
  DEMO_HOSPITALS,
  LifecycleError,
  searchHospitals,
  type Actor,
} from '../src';

const patient: Actor = { id: 'usr_patient', role: 'patient', displayLabel: 'You' };
const coordinator: Actor = { id: 'usr_coord', role: 'coordinator', displayLabel: 'MedT coordinator' };
const clock = { now: () => new Date('2026-12-08T10:00:00Z') };

const request = consultationRequestSchema.parse({
  contact: {
    fullName: 'Test Patient',
    email: 'patient@example.com',
    phone: { countryCode: '+60', number: '123456789' },
    countryOfResidence: 'Malaysia',
    preferredLanguage: 'Bahasa Melayu',
    preferredContactMethod: 'whatsapp',
    timeZone: 'Asia/Kuala_Lumpur',
  },
  specialtyId: 'cardiology',
  hospitalIds: ['demo-h1'],
  requestCoordinatorAssistance: false,
  travelTimeframe: 'flexible',
  inquiryText: 'Asking about a consultation and what is included in the price.',
  consent: { shareWithSelectedHospitals: true, shareWithCoordinator: true, acknowledgesNotAnAppointment: true, consentTextVersion: CONSENT_TEXT_VERSION },
});

describe('inquiry lifecycle', () => {
  it('creates a submitted inquiry with consent and sharing audit events, without PII in audit', () => {
    const { inquiry, audit } = createPatientInquiry(request, patient, createCounterIds(), clock);
    expect(inquiry.status).toBe('submitted');
    expect(inquiry.patientConsent?.consentedAt).toBe('2026-12-08T10:00:00.000Z');
    expect(audit.map((a) => a.action)).toEqual(['inquiry.created', 'consent.recorded', 'inquiry.shared']);
    const serialized = JSON.stringify(audit);
    expect(serialized).not.toContain('patient@example.com');
    expect(serialized).not.toContain('Test Patient');
    expect(serialized).not.toContain('consultation and what');
  });

  it('records who changed a status and when', () => {
    const ids = createCounterIds();
    const { inquiry } = createPatientInquiry(request, patient, ids, clock);
    const { inquiry: next } = changeStatus(inquiry, { toStatus: 'awaiting_hospital_response' }, coordinator, ids, clock);
    const last = next.timeline.at(-1)!;
    expect(last).toMatchObject({ type: 'status_changed', fromStatus: 'submitted', toStatus: 'awaiting_hospital_response' });
    expect(last.actor).toMatchObject({ id: 'usr_coord', role: 'coordinator' });
  });

  it('blocks patients from advancing hospital-side statuses', () => {
    const ids = createCounterIds();
    const { inquiry } = createPatientInquiry(request, patient, ids, clock);
    expect(() => changeStatus(inquiry, { toStatus: 'consultation_proposed' }, patient, ids, clock)).toThrow(LifecycleError);
  });

  it('only lets coordinators mark a visit completed', () => {
    const ids = createCounterIds();
    const { inquiry } = createPatientInquiry(request, patient, ids, clock);
    expect(() => changeStatus(inquiry, { toStatus: 'closed', closedReason: 'visit_completed' }, patient, ids, clock)).toThrow(/cannot close/);
    expect(changeStatus(inquiry, { toStatus: 'closed', closedReason: 'withdrawn' }, patient, ids, clock).inquiry.status).toBe('closed');
  });

  it('has no transitions out of closed', () => {
    expect(canRoleTransition('coordinator', 'closed', 'submitted')).toBe(false);
  });
});

describe('searchHospitals', () => {
  it('filters by specialty, verification and budget', () => {
    const results = searchHospitals(DEMO_HOSPITALS, { specialtyId: 'cardiology', verifiedOnly: true, maxBudgetInr: 5000 });
    expect(results.map((h) => h.id)).toEqual(['demo-h1']);
  });

  it('sorts by lowest indicative price', () => {
    const results = searchHospitals(DEMO_HOSPITALS, { specialtyId: 'orthopaedics', sort: 'price_low' });
    expect(results.map((h) => h.id)).toEqual(['demo-h7', 'demo-h5', 'demo-h2']);
  });
});
