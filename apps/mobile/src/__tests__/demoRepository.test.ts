import * as SecureStore from 'expo-secure-store';
import { CONSENT_TEXT_VERSION, type BrokerInquiryInput } from '@medt/shared';
import { createDemoRepository } from '@/data/demoRepository';
import { validateApiUrl } from '@/lib/config';

const brokerInput: BrokerInquiryInput = {
  contact: {
    fullName: 'Fictional Lead',
    email: 'lead@example.com',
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
  inquiryText: 'Patient would like to ask about a knee consultation and indicative costs.',
  saveAsDraft: false,
  consent: { patientConsentObtained: true, method: 'written_form', obtainedAt: new Date(Date.now() - 60_000).toISOString(), consentTextVersion: CONSENT_TEXT_VERSION },
};

describe('demo repository', () => {
  it('shows brokers only their own leads, and hides other leads by id', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('broker_a');
    const lead = await repo.createBrokerInquiry(brokerInput);
    expect(await repo.listBrokerInquiries()).toHaveLength(1);

    await repo.signIn('broker_b');
    expect(await repo.listBrokerInquiries()).toHaveLength(0);
    await expect(repo.getInquiry(lead.id)).rejects.toMatchObject({ kind: 'not_found' });
  });

  it('does not write inquiry text or contact details to device storage', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('broker_a');
    await repo.createBrokerInquiry(brokerInput);
    const stored = JSON.stringify([...((SecureStore as unknown as { __store: Map<string, string> }).__store.entries())]);
    expect(stored).not.toContain('knee consultation');
    expect(stored).not.toContain('lead@example.com');
  });

  it('only exposes allowed status changes to brokers', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('broker_a');
    const lead = await repo.createBrokerInquiry({ ...brokerInput, saveAsDraft: true });
    expect(lead.status).toBe('draft');
    const submitted = await repo.changeInquiryStatus(lead.id, { toStatus: 'submitted' });
    expect(submitted.timeline.at(-1)).toMatchObject({ toStatus: 'submitted', actor: { role: 'broker' } });
    await expect(repo.changeInquiryStatus(lead.id, { toStatus: 'consultation_proposed' })).rejects.toMatchObject({ kind: 'conflict' });
  });

  it('never creates an appointment until the demo coordinator confirms one', async () => {
    const repo = createDemoRepository({ latencyMs: 0 });
    await repo.signIn('broker_a');
    let lead = await repo.createBrokerInquiry(brokerInput);
    for (const expected of ['awaiting_hospital_response', 'consultation_proposed', 'patient_decision_pending']) {
      lead = await repo.simulateHospitalProgress(lead.id);
      expect(lead.status).toBe(expected);
      expect(lead.confirmedAppointment).toBeUndefined();
    }
    lead = await repo.simulateHospitalProgress(lead.id);
    expect(lead.confirmedAppointment).toBeDefined();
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
