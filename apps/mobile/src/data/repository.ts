import type {
  BrokerInquiryInput,
  City,
  ConsultationRequestInput,
  Hospital,
  HospitalSearchQuery,
  Inquiry,
  InquirySummary,
  ReferralTerms,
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

export type DemoPersona = 'patient' | 'broker_a' | 'broker_b';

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
  signOut(): Promise<void>;

  getSavedHospitalIds(): Promise<string[]>;
  setSavedHospitalIds(ids: string[]): Promise<string[]>;

  submitConsultationRequest(input: ConsultationRequestInput): Promise<Inquiry>;
  listMyInquiries(): Promise<InquirySummary[]>;
  getInquiry(id: string): Promise<Inquiry>;
  changeInquiryStatus(id: string, change: StatusChangeInput): Promise<Inquiry>;

  submitReview(input: ReviewSubmissionInput): Promise<{ id: string; moderation: string }>;
  reportReview(id: string, input: ReviewReportInput): Promise<void>;

  listBrokerInquiries(): Promise<InquirySummary[]>;
  createBrokerInquiry(input: BrokerInquiryInput): Promise<Inquiry>;
  getReferralTerms(): Promise<ReferralTerms>;
}

/** Demo-only operations used by clearly labelled "demo controls". */
export interface DemoSimulator {
  simulateHospitalProgress(inquiryId: string): Promise<Inquiry>;
}
