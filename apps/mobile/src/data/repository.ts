import type {
  AdminHospitalDetail,
  AdminHospitalRow,
  ContactDetails,
  ListingChangeInput,
  PatientProfileInput,
  City,
  ConsultationRequestInput,
  Hospital,
  HospitalSearchQuery,
  Inquiry,
  InquirySummary,
  RequestExpectations,
  Review,
  ReviewReportInput,
  ReviewSubmissionInput,
  Role,
  Specialty,
  StatusChangeInput,
} from '@medt/shared';

export interface Session {
  userId: string;
  role: Role;
  displayName: string;
}

/** The mobile app is patient-only. Partner (broker) roles exist server-side for a future partner portal. */
export type DemoPersona = 'patient' | 'admin';

/**
 * Everything the app needs from a backend. Two implementations:
 * - DemoRepository: in-app, fictional data, no network (clearly labelled).
 * - HttpRepository: talks to apps/api over HTTPS.
 * Screens depend only on this interface.
 */
export interface MedtRepository {
  readonly mode: 'demo' | 'api';

  getReference(): Promise<{ specialties: Specialty[]; cities: City[] }>;
  searchHospitals(query: HospitalSearchQuery): Promise<Hospital[]>;
  getHospital(id: string): Promise<{ hospital: Hospital; reviews: Review[] }>;
  getRequestExpectations(): Promise<RequestExpectations>;

  getSession(): Promise<Session | null>;
  signIn(persona: DemoPersona): Promise<Session>;
  /** Pilot email sign-in (no code is sent). Replace with OIDC / email OTP. */
  signInWithEmail(email: string): Promise<Session>;
  signOut(): Promise<void>;

  getMyProfile(): Promise<ContactDetails | null>;
  saveMyProfile(input: PatientProfileInput): Promise<ContactDetails>;

  getSavedHospitalIds(): Promise<string[]>;
  setSavedHospitalIds(ids: string[]): Promise<string[]>;

  submitConsultationRequest(input: ConsultationRequestInput): Promise<Inquiry>;
  listMyInquiries(): Promise<InquirySummary[]>;
  getInquiry(id: string): Promise<Inquiry>;
  changeInquiryStatus(id: string, change: StatusChangeInput): Promise<Inquiry>;

  submitReview(input: ReviewSubmissionInput): Promise<{ id: string; moderation: string }>;
  reportReview(id: string, input: ReviewReportInput): Promise<void>;

  // MedT listings team only. The server enforces the admin role.
  adminListHospitals(): Promise<AdminHospitalRow[]>;
  adminGetHospital(id: string): Promise<AdminHospitalDetail>;
  adminChangeListing(id: string, input: ListingChangeInput): Promise<AdminHospitalRow>;
}

/** Demo-only operations used by clearly labelled "demo controls". */
export interface DemoSimulator {
  simulateHospitalProgress(inquiryId: string): Promise<Inquiry>;
}
