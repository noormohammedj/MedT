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

describe('validateApiUrl', () => {
  it('requires HTTPS outside local development', () => {
    expect(validateApiUrl('https://api.example.com/', false)).toBe('https://api.example.com');
    expect(() => validateApiUrl('http://api.example.com', false)).toThrow(/https/);
    expect(validateApiUrl('http://localhost:4000', true)).toBe('http://localhost:4000');
    expect(() => validateApiUrl('http://localhost:4000', false)).toThrow();
  });
});
