/**
 * MedT domain types shared by the mobile app and the API.
 *
 * Every piece of hospital information carries an explicit `source` so the UI
 * can tell patients who said it: the hospital, MedT's coordination team,
 * other patients, or an estimate.
 */

/** `admin` is the MedT listings team: decides which hospitals are listed. */
export type Role = 'patient' | 'broker' | 'coordinator' | 'hospital_staff' | 'admin';

/** Who a piece of information comes from. Rendered as a visible label. */
export type InfoSource =
  | 'hospital_provided'
  | 'medt_coordination'
  | 'patient_review'
  | 'estimate';

/**
 * Verification of a hospital's listing by MedT's partner team.
 * - `verified`: documents checked by MedT staff (date recorded).
 * - `in_review`: documents received, checks not complete.
 * - `not_verified`: listing details are self-reported only.
 */
export type VerificationStatus = 'verified' | 'in_review' | 'not_verified';

export interface Specialty {
  id: string;
  name: string;
  /** Plain-language description, no outcome claims. */
  description: string;
}

export interface City {
  id: string;
  name: string;
  state: string;
  /** IANA time zone, used to show hospital-local times. */
  timeZone: string;
}

export interface ImageAsset {
  /** Remote URI, or null when no licensed image is available yet. */
  uri: string | null;
  alt: string;
  /** Licence and credit must be recorded for any real image. */
  license: string | null;
  credit: string | null;
}

export interface Doctor {
  id: string;
  name: string;
  specialtyId: string;
  /** Hospital-provided; not independently checked in the pilot. */
  qualificationsSummary: string;
  languages: string[];
  source: InfoSource;
}

export interface Accreditation {
  name: string;
  /** Hospital-reported unless `checkedByMedtOn` is set. */
  checkedByMedtOn: string | null;
  source: InfoSource;
}

export type Facility =
  | 'international_desk'
  | 'interpreter_services'
  | 'airport_pickup'
  | 'halal_meals'
  | 'vegetarian_meals'
  | 'family_accommodation'
  | 'pharmacy'
  | 'telehealth_followup';

export interface PriceRange {
  id: string;
  specialtyId: string;
  /** Name of the package or service, as described by the hospital. */
  label: string;
  currency: 'INR';
  min: number;
  max: number;
  /** Always an estimate. Final costs come only from the hospital after consultation. */
  source: Extract<InfoSource, 'hospital_provided' | 'estimate'>;
  includes: string[];
  excludes: string[];
  /** Things nobody knows until a clinician reviews the case. */
  unknowns: string[];
  lastUpdated: string;
}

export interface CoordinationService {
  id: string;
  name: string;
  description: string;
  /** Provided by MedT coordination, the hospital, or a third party. */
  providedBy: 'medt' | 'hospital' | 'third_party';
  pricing: string;
}

export interface Review {
  id: string;
  hospitalId: string;
  /** Display name chosen by the reviewer. Demo reviews are fictional. */
  authorDisplayName: string;
  authorCountry: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
  /** Context so readers can judge relevance. */
  visitMonth: string;
  specialtyId: string;
  /** True when MedT matched the review to a completed visit record. */
  visitConfirmed: boolean;
  moderation: 'published' | 'pending' | 'hidden';
  isDemo: boolean;
}

export interface Hospital {
  id: string;
  name: string;
  cityId: string;
  /** Neighbourhood-level location; no precise address in the pilot. */
  area: string;
  overview: string;
  specialtyIds: string[];
  facilities: Facility[];
  languages: string[];
  accreditations: Accreditation[];
  verification: {
    status: VerificationStatus;
    /** ISO date of last MedT check, if any. */
    checkedOn: string | null;
    note: string;
  };
  doctors: Doctor[];
  priceRanges: PriceRange[];
  services: CoordinationService[];
  photos: ImageAsset[];
  ratingSummary: { average: number | null; count: number };
  /** Typical response time to inquiries, hospital-reported, in hours. */
  typicalResponseHours: number;
  /** Seed data is fictional. The UI must say so wherever it is shown. */
  isDemo: boolean;
}

export interface HospitalSearchQuery {
  text?: string;
  specialtyId?: string;
  cityId?: string;
  verifiedOnly?: boolean;
  facilities?: Facility[];
  language?: string;
  /** Upper bound in INR for the lower end of the relevant price range. */
  maxBudgetInr?: number;
  sort?: 'recommended' | 'price_low' | 'rating' | 'response_time';
}

export type TravelTimeframe =
  | 'within_1_month'
  | '1_to_3_months'
  | '3_to_6_months'
  | 'flexible';

/**
 * Inquiry lifecycle. An inquiry is never an appointment: an appointment exists
 * only once `confirmedAppointment` is set by a coordinator or hospital.
 */
export type InquiryStatus =
  | 'draft'
  | 'submitted'
  | 'awaiting_hospital_response'
  | 'more_info_requested'
  | 'consultation_proposed'
  | 'patient_decision_pending'
  | 'closed';

export type ClosedReason =
  | 'visit_completed'
  | 'patient_declined'
  | 'hospital_declined'
  | 'withdrawn'
  | 'no_response';

export type ContactMethod = 'email' | 'phone' | 'whatsapp';

export interface PhoneNumber {
  /** E.164 country calling code including '+', e.g. "+65". */
  countryCode: string;
  /** National number, digits only. */
  number: string;
}

export interface ContactDetails {
  fullName: string;
  email: string;
  phone: PhoneNumber;
  countryOfResidence: string;
  preferredLanguage: string;
  preferredContactMethod: ContactMethod;
  timeZone: string;
}

export interface PatientConsent {
  /** Patient agrees their contact details and inquiry go to the selected hospitals. */
  shareWithSelectedHospitals: boolean;
  /** Patient agrees MedT coordinators may read the inquiry to help. */
  shareWithCoordinator: boolean;
  /** Patient acknowledges an inquiry is not an appointment or treatment plan. */
  acknowledgesNotAnAppointment: boolean;
  consentTextVersion: string;
}

export type BrokerConsentMethod = 'written_form' | 'electronic_signature' | 'recorded_verbal';

export interface BrokerRecordedConsent {
  /** Broker attests the patient consented to sharing with the destination below. */
  patientConsentObtained: boolean;
  method: BrokerConsentMethod;
  /** ISO date-time the patient gave consent. */
  obtainedAt: string;
  consentTextVersion: string;
}

export interface TimelineEvent {
  id: string;
  at: string;
  /** Opaque actor id plus role; no names or contact details. */
  actor: { id: string; role: Role | 'system'; displayLabel: string };
  type: 'created' | 'consent_recorded' | 'shared' | 'status_changed' | 'note';
  fromStatus?: InquiryStatus;
  toStatus?: InquiryStatus;
  /** Short operational note. Never clinical detail. */
  note?: string;
}

export interface ConfirmedAppointment {
  hospitalId: string;
  /** ISO date-time in hospital local time zone. */
  startsAt: string;
  timeZone: string;
  kind: 'video_consultation' | 'in_person_consultation';
  confirmedBy: 'hospital' | 'coordinator';
  confirmedAt: string;
}

/** Travel help a patient can ask for with their inquiry. A request, not a booking. */
export type TripHelp = 'stay_near_hospital' | 'airport_pickup' | 'visa_letter' | 'interpreter';

/**
 * Rough, city-level planning estimates for non-medical trip costs, in INR.
 * DEMO VALUES: illustrative only, not quotes from any provider.
 */
export interface CityTripEstimate {
  cityId: string;
  stayPerNightInr: { min: number; max: number };
  airportPickupInr: { min: number; max: number };
  nearestAirport: string;
}

export interface ConfirmedTravelArrangement {
  kind: 'airport_pickup' | 'accommodation' | 'visa_letter';
  summary: string;
  confirmedAt: string;
}

export interface Inquiry {
  id: string;
  reference: string;
  channel: 'patient_app' | 'broker';
  /** Owner: the patient user id, or the broker user id for broker leads. */
  ownerId: string;
  status: InquiryStatus;
  closedReason?: ClosedReason;
  contact: ContactDetails;
  specialtyId: string;
  destinationCityId?: string;
  hospitalIds: string[];
  requestCoordinatorAssistance: boolean;
  travelTimeframe: TravelTimeframe;
  /** Non-medical trip help the patient asked for. Requests only, nothing booked. */
  tripHelp: TripHelp[];
  /** Short, non-clinical description in the patient's words. Sensitive. */
  inquiryText: string;
  patientConsent?: PatientConsent & { consentedAt: string };
  brokerConsent?: BrokerRecordedConsent;
  confirmedAppointment?: ConfirmedAppointment;
  confirmedTravel: ConfirmedTravelArrangement[];
  coordinatorContact?: { name: string; email: string; phone: string; hours: string };
  timeline: TimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

/** Inquiry list item: safe to show in lists; excludes inquiry text and contact details. */
export interface InquirySummary {
  id: string;
  reference: string;
  status: InquiryStatus;
  closedReason?: ClosedReason;
  patientInitials: string;
  specialtyId: string;
  hospitalIds: string[];
  requestCoordinatorAssistance: boolean;
  hasConfirmedAppointment: boolean;
  updatedAt: string;
}

/** Configurable copy shown after an inquiry is submitted. */
export interface RequestExpectations {
  responseWindowBusinessDays: { min: number; max: number };
  coordinatorHours: string;
  coordinatorTimeZone: string;
  coordinatorEmail: string;
  coordinatorPhone: string;
  steps: string[];
}

/**
 * Referral arrangement shown to brokers. The pilot never calculates payouts:
 * any commission requires signed written partner terms.
 */
export interface ReferralTerms {
  status: 'not_configured' | 'configured';
  /** Human-readable summary of the written partner terms, if any. */
  summary: string;
  termsDocumentRef: string | null;
  effectiveFrom: string | null;
}

export interface AuditEvent {
  id: string;
  at: string;
  actorId: string;
  actorRole: Role | 'system';
  action:
    | 'consent.recorded'
    | 'inquiry.created'
    | 'inquiry.shared'
    | 'inquiry.status_changed'
    | 'review.submitted'
    | 'review.reported'
    | 'auth.sign_in'
    | 'listing.changed'
    | 'profile.updated';
  /** Resource ids only. Never names, contact details or inquiry text. */
  resourceId: string;
  metadata: Record<string, string>;
}
