import * as SecureStore from 'expo-secure-store';
import { CONSENT_TEXT_VERSION, type ConsultationRequestInput } from '@medt/shared';
import { createDemoRepository } from '@/data/demoRepository';
import { validateApiUrl } from '@/lib/config';

const patientInput: ConsultationRequestInput = {
  contact: {
    fullName: 'Fictional Patient',
    email: 'fictional@example.com',
    phone: { countryCode: '+62', number: '81234567' },
    countryOfResidence: 'Indonesia',
    preferredLanguage: 'Bahasa Indonesia',
    preferredContactMethod: 'whatsapp',
    timeZone: 'Asia/Jakarta',
  },
  specialtyId: 'orthopaedics',
  hospitalIds: ['demo-h2'],
  requestCoordinatorAssistance: false,
  travelTimeframe: 'flexible',
  tripHelp: ['stay_near_hospital', 'airport_pickup'],
  inquiryText: 'I would like to ask about a knee consultation and indicative costs.',
  consent: { shareWithSelectedHospitals: true, shareWithCoordinator: true, acknowledgesNotAnAppointment: true, consentTextVersion: CONSENT_TEXT_VERSION },
};

describe('demo repository', () => {
  it('lists only the signed-in patient\'s own inquiries, with the trip help they asked for', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('patient');
    const inquiry = await repo.submitConsultationRequest(patientInput);
    expect(inquiry.tripHelp).toEqual(['stay_near_hospital', 'airport_pickup']);
    expect(await repo.listMyInquiries()).toHaveLength(1);
    await repo.signOut();
    await expect(repo.getInquiry(inquiry.id)).rejects.toMatchObject({ kind: 'unauthorized' });
  });

  it('does not write inquiry text or contact details to device storage', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('patient');
    await repo.submitConsultationRequest(patientInput);
    const stored = JSON.stringify([...((SecureStore as unknown as { __store: Map<string, string> }).__store.entries())]);
    expect(stored).not.toContain('knee consultation');
    expect(stored).not.toContain('fictional@example.com');
  });

  it('does not let a patient advance hospital-side statuses', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('patient');
    const inquiry = await repo.submitConsultationRequest(patientInput);
    await expect(repo.changeInquiryStatus(inquiry.id, { toStatus: 'consultation_proposed' })).rejects.toMatchObject({ kind: 'conflict' });
  });

  it('never creates an appointment until the demo coordinator confirms one', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('patient');
    let inquiry = await repo.submitConsultationRequest(patientInput);
    for (const expected of ['awaiting_hospital_response', 'consultation_proposed', 'patient_decision_pending']) {
      inquiry = await repo.simulateHospitalProgress(inquiry.id);
      expect(inquiry.status).toBe(expected);
      expect(inquiry.confirmedAppointment).toBeUndefined();
    }
    inquiry = await repo.simulateHospitalProgress(inquiry.id);
    expect(inquiry.confirmedAppointment).toBeDefined();
  });
});

describe('demo listings admin', () => {
  it('refuses admin calls from patients', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('patient');
    await expect(repo.adminListHospitals()).rejects.toMatchObject({ kind: 'forbidden' });
  });

  it('hides a suspended hospital from patients and notes open inquiries', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('patient');
    const inquiry = await repo.submitConsultationRequest({ ...patientInput, hospitalIds: ['demo-h7'] });
    await repo.signIn('admin');
    await expect(repo.adminChangeListing('demo-h7', { action: 'suspend', reason: 'low_ratings', note: 'short' })).rejects.toMatchObject({ kind: 'validation' });
    const row = await repo.adminChangeListing('demo-h7', { action: 'suspend', reason: 'low_ratings', note: 'Low ratings and slow replies this quarter.' });
    expect(row.listing.status).toBe('suspended');
    expect((await repo.searchHospitals({})).map((h) => h.id)).not.toContain('demo-h7');
    await expect(repo.getHospital('demo-h7')).rejects.toMatchObject({ kind: 'not_found' });
    await repo.signIn('patient');
    expect((await repo.getInquiry(inquiry.id)).timeline.at(-1)?.note).toMatch(/no longer accepting new patients/);
  });

  it('shows a pending hospital only after approval', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await expect(repo.getHospital('demo-h6')).rejects.toMatchObject({ kind: 'not_found' });
    await repo.signIn('admin');
    await repo.adminChangeListing('demo-h6', { action: 'approve', reason: 'meets_criteria' });
    expect((await repo.getHospital('demo-h6')).hospital.id).toBe('demo-h6');
  });
});

describe('demo sign-in and profile', () => {
  it('keeps profiles per email account, in memory only', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signInWithEmail('a@example.com');
    await repo.saveMyProfile(patientInput.contact);
    expect((await repo.getMyProfile())?.fullName).toBe('Fictional Patient');
    await repo.signInWithEmail('b@example.com');
    expect(await repo.getMyProfile()).toBeNull();
    const stored = JSON.stringify([...((SecureStore as unknown as { __store: Map<string, string> }).__store.entries())]);
    expect(stored).not.toContain('Fictional Patient');
  });

  it('rejects an invalid email', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await expect(repo.signInWithEmail('nope')).rejects.toMatchObject({ kind: 'validation' });
  });
});

describe('validateApiUrl', () => {
  it('requires HTTPS outside local development', () => {
    expect(validateApiUrl('https://api.example.com/', false)).toBe('https://api.example.com');
    expect(() => validateApiUrl('http://api.example.com', false)).toThrow(/https/);
    expect(validateApiUrl('http://localhost:4000', true)).toBe('http://localhost:4000');
    expect(() => validateApiUrl('http://localhost:4000', false)).toThrow();
  });
});
