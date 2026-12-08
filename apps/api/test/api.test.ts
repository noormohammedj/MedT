import { Writable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { CONSENT_TEXT_VERSION, createDemoListings, DEMO_HOSPITALS, DEMO_REVIEWS } from '@medt/shared';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { createMemoryStore, type Store } from '../src/store';

const config = loadConfig({
  NODE_ENV: 'test',
  AUTH_TOKEN_SECRET: 'test-secret-test-secret-test-secret-123',
  DEMO_AUTH_ENABLED: 'true',
});

const SENSITIVE_TEXT = 'Sensitive inquiry text that must never be logged anywhere.';

const patientRequest = (overrides: Record<string, unknown> = {}) => ({
  contact: {
    fullName: 'Fictional Patient',
    email: 'fictional.patient@example.com',
    phone: { countryCode: '+62', number: '81234567890' },
    countryOfResidence: 'Indonesia',
    preferredLanguage: 'Bahasa Indonesia',
    preferredContactMethod: 'whatsapp',
    timeZone: 'Asia/Jakarta',
  },
  specialtyId: 'cardiology',
  hospitalIds: ['demo-h1'],
  requestCoordinatorAssistance: false,
  travelTimeframe: '1_to_3_months',
  inquiryText: SENSITIVE_TEXT,
  consent: { shareWithSelectedHospitals: true, shareWithCoordinator: false, acknowledgesNotAnAppointment: true, consentTextVersion: CONSENT_TEXT_VERSION },
  ...overrides,
});

const brokerRequest = (overrides: Record<string, unknown> = {}) => {
  const { consent: _c, ...rest } = patientRequest();
  return {
    ...rest,
    saveAsDraft: false,
    consent: { patientConsentObtained: true, method: 'written_form', obtainedAt: new Date(Date.now() - 3600_000).toISOString(), consentTextVersion: CONSENT_TEXT_VERSION },
    ...overrides,
  };
};

let app: FastifyInstance;
let store: Store;
let logs: string;

async function signIn(persona: string) {
  const res = await app.inject({ method: 'POST', url: '/v1/auth/demo-sign-in', payload: { persona } });
  expect(res.statusCode).toBe(200);
  return { authorization: `Bearer ${res.json().token}` };
}

beforeEach(async () => {
  logs = '';
  store = createMemoryStore(DEMO_REVIEWS, createDemoListings(DEMO_HOSPITALS));
  const logStream = new Writable({ write(chunk, _enc, cb) { logs += chunk.toString(); cb(); } });
  app = await buildApp(config, { store, logStream });
});

afterEach(async () => {
  await app.close();
});

describe('public catalogue', () => {
  it('searches hospitals with filters', async () => {
    const res = await app.inject({ url: '/v1/hospitals?specialtyId=cardiology&verifiedOnly=true' });
    expect(res.statusCode).toBe(200);
    expect(res.json().results.map((h: { id: string }) => h.id)).toEqual(['demo-h1']);
  });

  it('returns 404 for unknown hospitals', async () => {
    expect((await app.inject({ url: '/v1/hospitals/nope' })).statusCode).toBe(404);
  });
});

describe('authentication and authorization', () => {
  it('rejects protected requests without a valid token', async () => {
    expect((await app.inject({ url: '/v1/patient/inquiries' })).statusCode).toBe(401);
    expect((await app.inject({ url: '/v1/patient/inquiries', headers: { authorization: 'Bearer forged.token' } })).statusCode).toBe(401);
  });

  it('rejects the wrong role', async () => {
    const broker = await signIn('broker_a');
    const res = await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: broker, payload: patientRequest() });
    expect(res.statusCode).toBe(403);
  });

  it('disables demo sign-in when not enabled', async () => {
    const locked = await buildApp({ ...config, DEMO_AUTH_ENABLED: false });
    const res = await locked.inject({ method: 'POST', url: '/v1/auth/demo-sign-in', payload: { persona: 'patient' } });
    expect(res.statusCode).toBe(404);
    await locked.close();
  });

  it('refuses demo auth in production config', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', AUTH_TOKEN_SECRET: 'x'.repeat(40), DEMO_AUTH_ENABLED: 'true' })).toThrow(/production/);
  });
});

describe('patient consultation request', () => {
  it('requires consent before sharing', async () => {
    const patient = await signIn('patient');
    const res = await app.inject({
      method: 'POST', url: '/v1/patient/inquiries', headers: patient,
      payload: patientRequest({ consent: { shareWithSelectedHospitals: false, shareWithCoordinator: false, acknowledgesNotAnAppointment: true, consentTextVersion: CONSENT_TEXT_VERSION } }),
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().fields['consent.shareWithSelectedHospitals']).toBeDefined();
    expect(store.listAudit().some((a) => a.action === 'consent.recorded')).toBe(false);
  });

  it('creates an inquiry, records consent and sharing audit events, and never logs the payload', async () => {
    const patient = await signIn('patient');
    const res = await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: patient, payload: patientRequest() });
    expect(res.statusCode).toBe(201);
    const { inquiry } = res.json();
    expect(inquiry.status).toBe('submitted');
    expect(inquiry.confirmedAppointment).toBeUndefined();
    const actions = store.listAudit().map((a) => a.action);
    expect(actions).toEqual(expect.arrayContaining(['consent.recorded', 'inquiry.shared', 'inquiry.created']));
    expect(logs).not.toContain(SENSITIVE_TEXT);
    expect(logs).not.toContain('fictional.patient@example.com');
    expect(logs).not.toContain('81234567890');
    expect(logs).not.toContain('Bearer');
    expect(JSON.stringify(store.listAudit())).not.toContain('fictional.patient@example.com');
  });

  it('lists only the patient\'s own inquiries, as summaries without inquiry text', async () => {
    const patient = await signIn('patient');
    await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: patient, payload: patientRequest() });
    const res = await app.inject({ url: '/v1/patient/inquiries', headers: patient });
    expect(res.json().inquiries).toHaveLength(1);
    expect(JSON.stringify(res.json())).not.toContain(SENSITIVE_TEXT);
  });

  it('rate limits inquiry creation', async () => {
    const patient = await signIn('patient');
    let last = 0;
    for (let i = 0; i < 11; i++) {
      last = (await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: patient, payload: patientRequest() })).statusCode;
    }
    expect(last).toBe(429);
  });
});

describe('broker leads', () => {
  it('brokers only see and access their own leads', async () => {
    const brokerA = await signIn('broker_a');
    const brokerB = await signIn('broker_b');
    const created = await app.inject({ method: 'POST', url: '/v1/broker/inquiries', headers: brokerA, payload: brokerRequest() });
    expect(created.statusCode).toBe(201);
    const id = created.json().inquiry.id;

    expect((await app.inject({ url: '/v1/broker/inquiries', headers: brokerA })).json().inquiries).toHaveLength(1);
    expect((await app.inject({ url: '/v1/broker/inquiries', headers: brokerB })).json().inquiries).toHaveLength(0);
    expect((await app.inject({ url: `/v1/inquiries/${id}`, headers: brokerB })).statusCode).toBe(404);
    const statusByOther = await app.inject({ method: 'POST', url: `/v1/inquiries/${id}/status`, headers: brokerB, payload: { toStatus: 'closed', closedReason: 'withdrawn' } });
    expect(statusByOther.statusCode).toBe(404);
  });

  it('requires recorded patient consent', async () => {
    const broker = await signIn('broker_a');
    const res = await app.inject({
      method: 'POST', url: '/v1/broker/inquiries', headers: broker,
      payload: brokerRequest({ consent: { patientConsentObtained: false, method: 'written_form', obtainedAt: new Date().toISOString(), consentTextVersion: CONSENT_TEXT_VERSION } }),
    });
    expect(res.statusCode).toBe(400);
  });

  it('tracks draft → submitted → hospital statuses with actor history', async () => {
    const broker = await signIn('broker_a');
    const staff = await signIn('hospital_staff_h1');
    const coordinator = await signIn('coordinator');
    const draft = await app.inject({ method: 'POST', url: '/v1/broker/inquiries', headers: broker, payload: brokerRequest({ saveAsDraft: true }) });
    const id = draft.json().inquiry.id;
    expect(draft.json().inquiry.status).toBe('draft');

    // Hospital cannot see drafts.
    expect((await app.inject({ url: `/v1/inquiries/${id}`, headers: staff })).statusCode).toBe(404);

    expect((await app.inject({ method: 'POST', url: `/v1/inquiries/${id}/status`, headers: broker, payload: { toStatus: 'submitted' } })).statusCode).toBe(200);
    // Broker cannot jump to a hospital-side status.
    expect((await app.inject({ method: 'POST', url: `/v1/inquiries/${id}/status`, headers: broker, payload: { toStatus: 'consultation_proposed' } })).statusCode).toBe(409);

    expect((await app.inject({ method: 'POST', url: `/v1/inquiries/${id}/status`, headers: coordinator, payload: { toStatus: 'awaiting_hospital_response' } })).statusCode).toBe(200);
    const proposed = await app.inject({ method: 'POST', url: `/v1/inquiries/${id}/status`, headers: staff, payload: { toStatus: 'consultation_proposed', note: 'Video consultation offered.' } });
    expect(proposed.statusCode).toBe(200);
    const timeline = proposed.json().inquiry.timeline as Array<{ toStatus?: string; actor: { role: string } }>;
    expect(timeline.filter((e) => e.toStatus).map((e) => [e.toStatus, e.actor.role])).toEqual([
      ['draft', 'broker'],
      ['submitted', 'broker'],
      ['awaiting_hospital_response', 'coordinator'],
      ['consultation_proposed', 'hospital_staff'],
    ]);
  });

  it('shows referral terms as not configured, with no payout figures', async () => {
    const broker = await signIn('broker_a');
    const res = await app.inject({ url: '/v1/broker/referral-terms', headers: broker });
    expect(res.json().status).toBe('not_configured');
    expect(JSON.stringify(res.json())).not.toMatch(/\d+\s?%/);
  });
});

describe('coordinator view respects patient consent', () => {
  it('withholds contact details and inquiry text when the patient did not allow coordinators', async () => {
    const patient = await signIn('patient');
    const coordinator = await signIn('coordinator');
    const created = await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: patient, payload: patientRequest() });
    const res = await app.inject({ url: `/v1/inquiries/${created.json().inquiry.id}`, headers: coordinator });
    expect(res.statusCode).toBe(200);
    expect(JSON.stringify(res.json())).not.toContain(SENSITIVE_TEXT);
    expect(JSON.stringify(res.json())).not.toContain('fictional.patient@example.com');
  });
});

describe('reviews', () => {
  it('only allows reviews after a coordinator marks the visit completed', async () => {
    const patient = await signIn('patient');
    const coordinator = await signIn('coordinator');
    const id = (await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: patient, payload: patientRequest() })).json().inquiry.id;
    const review = { inquiryId: id, hospitalId: 'demo-h1', rating: 4, title: 'Helpful desk', body: 'The international desk explained everything clearly and on time.', displayName: 'F.P.' };
    expect((await app.inject({ method: 'POST', url: '/v1/patient/reviews', headers: patient, payload: review })).statusCode).toBe(409);
    await app.inject({ method: 'POST', url: `/v1/inquiries/${id}/status`, headers: coordinator, payload: { toStatus: 'closed', closedReason: 'visit_completed' } });
    const res = await app.inject({ method: 'POST', url: '/v1/patient/reviews', headers: patient, payload: review });
    expect(res.statusCode).toBe(201);
    expect(res.json().review.moderation).toBe('pending');
  });
});

describe('MedT listings team (admin)', () => {
  const suspend = { action: 'suspend', reason: 'low_ratings', note: 'Two low ratings and slow replies; asked the hospital to respond.' };

  it('refuses listing changes from every non-admin role, and from no token', async () => {
    for (const persona of ['patient', 'broker_a', 'coordinator', 'hospital_staff_h1']) {
      const headers = await signIn(persona);
      expect((await app.inject({ url: '/v1/admin/hospitals', headers })).statusCode).toBe(403);
      expect((await app.inject({ method: 'POST', url: '/v1/admin/hospitals/demo-h7/listing', headers, payload: suspend })).statusCode).toBe(403);
    }
    expect((await app.inject({ method: 'POST', url: '/v1/admin/hospitals/demo-h7/listing', payload: suspend })).statusCode).toBe(401);
  });

  it('keeps pending hospitals out of patient search until approved', async () => {
    const pending = await app.inject({ url: '/v1/hospitals/demo-h6' });
    expect(pending.statusCode).toBe(404);
    const admin = await signIn('admin');
    const list = (await app.inject({ url: '/v1/admin/hospitals', headers: admin })).json().hospitals;
    expect(list.find((r: { hospital: { id: string } }) => r.hospital.id === 'demo-h6').listing.status).toBe('pending_review');
    const res = await app.inject({ method: 'POST', url: '/v1/admin/hospitals/demo-h6/listing', headers: admin, payload: { action: 'approve', reason: 'meets_criteria' } });
    expect(res.statusCode).toBe(200);
    expect((await app.inject({ url: '/v1/hospitals/demo-h6' })).statusCode).toBe(200);
  });

  it('suspends a hospital: hidden from search, new inquiries refused, open inquiries get a note, audit has codes only', async () => {
    const patient = await signIn('patient');
    const created = await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: patient, payload: patientRequest({ hospitalIds: ['demo-h7'], specialtyId: 'orthopaedics' }) });
    expect(created.statusCode).toBe(201);
    const inquiryId = created.json().inquiry.id;

    const admin = await signIn('admin');
    const detail = (await app.inject({ url: '/v1/admin/hospitals/demo-h7', headers: admin })).json();
    expect(detail.signals.flags.length).toBeGreaterThan(0);
    expect(detail.signals.openInquiries).toBe(1);
    expect(JSON.stringify(detail)).not.toContain(SENSITIVE_TEXT);
    expect(JSON.stringify(detail)).not.toContain('fictional.patient@example.com');

    const res = await app.inject({ method: 'POST', url: '/v1/admin/hospitals/demo-h7/listing', headers: admin, payload: suspend });
    expect(res.statusCode).toBe(200);
    expect(res.json().listing.status).toBe('suspended');

    const search = (await app.inject({ url: '/v1/hospitals?specialtyId=orthopaedics' })).json().results.map((h: { id: string }) => h.id);
    expect(search).not.toContain('demo-h7');
    const again = await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: patient, payload: patientRequest({ hospitalIds: ['demo-h7'], specialtyId: 'orthopaedics' }) });
    expect(again.statusCode).toBe(400);

    const inquiry = (await app.inject({ url: `/v1/inquiries/${inquiryId}`, headers: patient })).json().inquiry;
    expect(inquiry.status).toBe('submitted');
    expect(inquiry.timeline.at(-1).note).toMatch(/no longer accepting new patients/);

    const audit = store.listAudit().filter((a) => a.action === 'listing.changed');
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ actorRole: 'admin', resourceId: 'demo-h7', metadata: { action: 'suspend', reason: 'low_ratings', fromStatus: 'listed', toStatus: 'suspended' } });
    expect(JSON.stringify(audit)).not.toContain('asked the hospital');
  });

  it('requires a reason note to remove, and refuses impossible transitions', async () => {
    const admin = await signIn('admin');
    const noNote = await app.inject({ method: 'POST', url: '/v1/admin/hospitals/demo-h7/listing', headers: admin, payload: { action: 'remove', reason: 'low_ratings' } });
    expect(noNote.statusCode).toBe(400);
    const reinstate = await app.inject({ method: 'POST', url: '/v1/admin/hospitals/demo-h7/listing', headers: admin, payload: { action: 'reinstate', reason: 'issue_resolved' } });
    expect(reinstate.statusCode).toBe(409);
  });

  it('cannot read patient inquiries', async () => {
    const patient = await signIn('patient');
    const created = await app.inject({ method: 'POST', url: '/v1/patient/inquiries', headers: patient, payload: patientRequest() });
    const admin = await signIn('admin');
    expect((await app.inject({ url: `/v1/inquiries/${created.json().inquiry.id}`, headers: admin })).statusCode).toBe(404);
  });
});

describe('patient sign-in and profile', () => {
  it('gives each email its own account and keeps profiles separate', async () => {
    const a = await app.inject({ method: 'POST', url: '/v1/auth/demo-email-sign-in', payload: { email: 'Person.A@example.com' } });
    const b = await app.inject({ method: 'POST', url: '/v1/auth/demo-email-sign-in', payload: { email: 'person.b@example.com' } });
    expect(a.json().user.id).not.toBe(b.json().user.id);
    const headersA = { authorization: `Bearer ${a.json().token}` };
    const headersB = { authorization: `Bearer ${b.json().token}` };
    const profile = patientRequest().contact;
    expect((await app.inject({ method: 'PUT', url: '/v1/patient/profile', headers: headersA, payload: profile })).statusCode).toBe(200);
    expect((await app.inject({ url: '/v1/patient/profile', headers: headersA })).json().profile.fullName).toBe('Fictional Patient');
    expect((await app.inject({ url: '/v1/patient/profile', headers: headersB })).json().profile).toBeNull();
    expect(logs).not.toContain('fictional.patient@example.com');
    expect(logs).not.toContain('person.a@example.com');
  });

  it('validates the email and the profile', async () => {
    expect((await app.inject({ method: 'POST', url: '/v1/auth/demo-email-sign-in', payload: { email: 'nope' } })).statusCode).toBe(400);
    const headers = await signIn('patient');
    expect((await app.inject({ method: 'PUT', url: '/v1/patient/profile', headers, payload: { fullName: 'A' } })).statusCode).toBe(400);
  });
});
