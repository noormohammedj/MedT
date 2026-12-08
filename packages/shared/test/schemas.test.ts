import { describe, expect, it } from 'vitest';
import {
  brokerInquirySchema,
  consultationRequestSchema,
  CONSENT_TEXT_VERSION,
  fieldErrors,
  type ConsultationRequestInput,
} from '../src';

const validRequest = (): ConsultationRequestInput => ({
  contact: {
    fullName: 'Test Patient',
    email: 'Test.Patient@Example.com ',
    phone: { countryCode: '+65', number: '9123 4567' },
    countryOfResidence: 'Singapore',
    preferredLanguage: 'English',
    preferredContactMethod: 'email',
    timeZone: 'Asia/Singapore',
  },
  specialtyId: 'cardiology',
  hospitalIds: ['demo-h1'],
  requestCoordinatorAssistance: false,
  travelTimeframe: '1_to_3_months',
  inquiryText: 'I would like to ask about a consultation and what it includes.',
  consent: {
    shareWithSelectedHospitals: true,
    shareWithCoordinator: false,
    acknowledgesNotAnAppointment: true,
    consentTextVersion: CONSENT_TEXT_VERSION,
  },
});

describe('consultationRequestSchema', () => {
  it('accepts a valid request and normalises contact details', () => {
    const parsed = consultationRequestSchema.parse(validRequest());
    expect(parsed.contact.email).toBe('test.patient@example.com');
    expect(parsed.contact.phone.number).toBe('91234567');
  });

  it('defaults trip help to none and rejects unknown kinds', () => {
    expect(consultationRequestSchema.parse(validRequest()).tripHelp).toEqual([]);
    expect(consultationRequestSchema.parse({ ...validRequest(), tripHelp: ['stay_near_hospital', 'airport_pickup'] }).tripHelp).toHaveLength(2);
    expect(consultationRequestSchema.safeParse({ ...validRequest(), tripHelp: ['flight_booking'] }).success).toBe(false);
  });

  it('rejects a request without consent to share with hospitals', () => {
    const input = validRequest();
    input.consent.shareWithSelectedHospitals = false as unknown as true;
    const result = consultationRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrors(result.error)['consent.shareWithSelectedHospitals']).toMatch(/agree to share/);
  });

  it('requires acknowledging the inquiry is not an appointment', () => {
    const input = validRequest();
    input.consent.acknowledgesNotAnAppointment = false as unknown as true;
    expect(consultationRequestSchema.safeParse(input).success).toBe(false);
  });

  it('rejects an outdated consent text version', () => {
    const input = validRequest();
    input.consent.consentTextVersion = 'old' as typeof CONSENT_TEXT_VERSION;
    expect(consultationRequestSchema.safeParse(input).success).toBe(false);
  });

  it('requires a hospital or coordinator assistance', () => {
    const input = validRequest();
    input.hospitalIds = [];
    const result = consultationRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrors(result.error).hospitalIds).toMatch(/coordinator/);
  });

  it('requires coordinator consent when coordinator assistance is requested', () => {
    const input = validRequest();
    input.hospitalIds = [];
    input.requestCoordinatorAssistance = true;
    const result = consultationRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrors(result.error)['consent.shareWithCoordinator']).toBeDefined();
    input.consent.shareWithCoordinator = true;
    expect(consultationRequestSchema.safeParse(input).success).toBe(true);
  });

  it('validates phone, email and inquiry length', () => {
    const input = validRequest();
    input.contact.phone = { countryCode: '65', number: '12' };
    input.contact.email = 'not-an-email';
    input.inquiryText = 'too short';
    const result = consultationRequestSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = fieldErrors(result.error);
      expect(errors['contact.phone.countryCode']).toBeDefined();
      expect(errors['contact.phone.number']).toBeDefined();
      expect(errors['contact.email']).toBeDefined();
      expect(errors.inquiryText).toBeDefined();
    }
  });

  it('limits the number of hospitals', () => {
    const input = validRequest();
    input.hospitalIds = ['a', 'b', 'c', 'd'];
    expect(consultationRequestSchema.safeParse(input).success).toBe(false);
  });
});

describe('brokerInquirySchema', () => {
  const base = () => {
    const { consent: _c, ...rest } = validRequest();
    return {
      ...rest,
      saveAsDraft: false,
      consent: {
        patientConsentObtained: true as const,
        method: 'written_form' as const,
        obtainedAt: new Date(Date.now() - 60_000).toISOString(),
        consentTextVersion: CONSENT_TEXT_VERSION,
      },
    };
  };

  it('accepts a valid broker inquiry', () => {
    expect(brokerInquirySchema.safeParse(base()).success).toBe(true);
  });

  it('requires recorded patient consent', () => {
    const input = base();
    (input.consent as { patientConsentObtained: boolean }).patientConsentObtained = false;
    expect(brokerInquirySchema.safeParse(input).success).toBe(false);
  });

  it('rejects consent dated in the future', () => {
    const input = base();
    input.consent.obtainedAt = new Date(Date.now() + 86_400_000).toISOString();
    expect(brokerInquirySchema.safeParse(input).success).toBe(false);
  });

  it('allows only one patient-selected hospital', () => {
    const input = base();
    input.hospitalIds = ['demo-h1', 'demo-h2'];
    expect(brokerInquirySchema.safeParse(input).success).toBe(false);
  });
});
