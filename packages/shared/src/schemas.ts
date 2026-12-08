import { z } from 'zod';
import { INQUIRY_STATUSES } from './status';

/**
 * Validation schemas shared by the app (for instant feedback) and the API
 * (authoritative). The API must always re-validate; client checks are UX only.
 */

export const CONSENT_TEXT_VERSION = 'pilot-2026-12-v1';
export const INQUIRY_TEXT_MIN = 20;
export const INQUIRY_TEXT_MAX = 800;
export const MAX_HOSPITALS_PER_INQUIRY = 3;

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

export const phoneSchema = z.object({
  countryCode: z
    .string()
    .regex(/^\+[1-9]\d{0,3}$/, 'Choose a country code.'),
  number: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s()-]/g, ''))
    .pipe(z.string().regex(/^\d{6,14}$/, 'Enter a phone number of 6 to 14 digits, without the country code.')),
});

export const contactMethodSchema = z.enum(['email', 'phone', 'whatsapp']);
export const tripHelpSchema = z.enum(['stay_near_hospital', 'airport_pickup', 'visa_letter', 'interpreter']);

export const travelTimeframeSchema = z.enum(['within_1_month', '1_to_3_months', '3_to_6_months', 'flexible']);
export const inquiryStatusSchema = z.enum(INQUIRY_STATUSES as [string, ...string[]]);
export const closedReasonSchema = z.enum([
  'visit_completed',
  'patient_declined',
  'hospital_declined',
  'withdrawn',
  'no_response',
]);

export const contactDetailsSchema = z.object({
  fullName: trimmed(2, 100, 'Full name'),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')),
  phone: phoneSchema,
  countryOfResidence: trimmed(2, 60, 'Country of residence'),
  preferredLanguage: trimmed(2, 40, 'Preferred language'),
  preferredContactMethod: contactMethodSchema,
  timeZone: trimmed(3, 64, 'Time zone'),
});

/**
 * The inquiry is a short, non-clinical summary. We discourage (but cannot
 * fully detect) detailed medical history; records are out of scope for the pilot.
 */
export const inquiryTextSchema = z
  .string()
  .trim()
  .min(INQUIRY_TEXT_MIN, `Please write at least ${INQUIRY_TEXT_MIN} characters so the hospital understands what you are asking.`)
  .max(INQUIRY_TEXT_MAX, `Please keep this under ${INQUIRY_TEXT_MAX} characters. A coordinator can collect more later.`);

const hospitalIdsSchema = z
  .array(z.string().min(1).max(64))
  .max(MAX_HOSPITALS_PER_INQUIRY, `Choose up to ${MAX_HOSPITALS_PER_INQUIRY} hospitals.`);

export const patientConsentSchema = z.object({
  shareWithSelectedHospitals: z.literal(true, {
    error: 'You need to agree to share your details with the selected hospitals before sending.',
  }),
  shareWithCoordinator: z.boolean(),
  acknowledgesNotAnAppointment: z.literal(true, {
    error: 'Please confirm you understand this is an inquiry, not a booking.',
  }),
  consentTextVersion: z.literal(CONSENT_TEXT_VERSION, { error: 'Consent text is out of date. Please review it again.' }),
});

export const consultationRequestSchema = z
  .object({
    contact: contactDetailsSchema,
    specialtyId: trimmed(1, 64, 'Specialty'),
    hospitalIds: hospitalIdsSchema,
    requestCoordinatorAssistance: z.boolean(),
    travelTimeframe: travelTimeframeSchema,
    tripHelp: z.array(tripHelpSchema).max(4).default([]),
    inquiryText: inquiryTextSchema,
    consent: patientConsentSchema,
  })
  .superRefine((value, ctx) => {
    if (value.hospitalIds.length === 0 && !value.requestCoordinatorAssistance) {
      ctx.addIssue({
        code: 'custom',
        path: ['hospitalIds'],
        message: 'Choose at least one hospital, or ask a coordinator to help you choose.',
      });
    }
    if (value.requestCoordinatorAssistance && !value.consent.shareWithCoordinator) {
      ctx.addIssue({
        code: 'custom',
        path: ['consent', 'shareWithCoordinator'],
        message: 'To get coordinator help, allow MedT coordinators to read your inquiry.',
      });
    }
  });

export type ConsultationRequestInput = z.input<typeof consultationRequestSchema>;
export type ConsultationRequest = z.output<typeof consultationRequestSchema>;

export const brokerRecordedConsentSchema = z.object({
  patientConsentObtained: z.literal(true, {
    error: 'Record that the patient consented before sharing their details.',
  }),
  method: z.enum(['written_form', 'electronic_signature', 'recorded_verbal']),
  obtainedAt: z.iso.datetime({ error: 'Enter when consent was obtained.' }).refine(
    (value) => new Date(value).getTime() <= Date.now() + 5 * 60 * 1000,
    'Consent date cannot be in the future.',
  ),
  consentTextVersion: z.literal(CONSENT_TEXT_VERSION, { error: 'Consent text is out of date.' }),
});

export const brokerInquirySchema = z
  .object({
    contact: contactDetailsSchema,
    specialtyId: trimmed(1, 64, 'Specialty'),
    destinationCityId: z.string().max(64).optional(),
    hospitalIds: hospitalIdsSchema,
    requestCoordinatorAssistance: z.boolean(),
    travelTimeframe: travelTimeframeSchema,
    inquiryText: inquiryTextSchema,
    consent: brokerRecordedConsentSchema,
    /** Save as draft (true) or submit immediately (false). */
    saveAsDraft: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.hospitalIds.length > 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['hospitalIds'],
        message: 'Brokers submit to one patient-selected hospital at a time.',
      });
    }
    if (value.hospitalIds.length === 0 && !value.requestCoordinatorAssistance) {
      ctx.addIssue({
        code: 'custom',
        path: ['hospitalIds'],
        message: "Choose the patient's selected hospital, or request coordinator assistance.",
      });
    }
  });

export type BrokerInquiryInput = z.input<typeof brokerInquirySchema>;
export type BrokerInquiry = z.output<typeof brokerInquirySchema>;

export const statusChangeSchema = z
  .object({
    toStatus: inquiryStatusSchema,
    closedReason: closedReasonSchema.optional(),
    note: z.string().trim().max(280, 'Keep notes under 280 characters.').optional(),
  })
  .superRefine((value, ctx) => {
    if (value.toStatus === 'closed' && !value.closedReason) {
      ctx.addIssue({ code: 'custom', path: ['closedReason'], message: 'Choose why the inquiry is closing.' });
    }
  });

export type StatusChangeInput = z.input<typeof statusChangeSchema>;

export const reviewSubmissionSchema = z.object({
  inquiryId: z.string().min(1).max(64),
  hospitalId: z.string().min(1).max(64),
  rating: z.number().int().min(1, 'Choose a rating.').max(5),
  title: trimmed(3, 80, 'Title'),
  body: trimmed(30, 1500, 'Review'),
  displayName: trimmed(2, 40, 'Display name'),
});

export type ReviewSubmissionInput = z.input<typeof reviewSubmissionSchema>;

export const reviewReportSchema = z.object({
  reason: z.enum(['personal_information', 'medical_claim', 'offensive', 'spam', 'other']),
  details: z.string().trim().max(280).optional(),
});

export type ReviewReportInput = z.input<typeof reviewReportSchema>;

export const hospitalSearchQuerySchema = z.object({
  text: z.string().trim().max(80).optional(),
  specialtyId: z.string().max(64).optional(),
  cityId: z.string().max(64).optional(),
  verifiedOnly: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .optional(),
  facilities: z
    .union([z.string(), z.array(z.string())])
    .transform((value) => (Array.isArray(value) ? value : value.split(',').filter(Boolean)))
    .optional(),
  language: z.string().max(40).optional(),
  maxBudgetInr: z.coerce.number().int().positive().max(100_000_000).optional(),
  sort: z.enum(['recommended', 'price_low', 'rating', 'response_time']).optional(),
});

/** Flatten zod issues into a `{ 'contact.email': 'message' }` map for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.');
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/**
 * Patient profile: the contact details a patient can save once and reuse in
 * inquiries. Same rules as inquiry contact details. Kept server-side (or in
 * memory in the demo), never in plain device storage.
 */
export const patientProfileSchema = contactDetailsSchema;
export type PatientProfileInput = z.input<typeof patientProfileSchema>;

/** Pilot sign-in: email only, no password. Replace with OIDC / email OTP. */
export const demoEmailSignInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')),
});
