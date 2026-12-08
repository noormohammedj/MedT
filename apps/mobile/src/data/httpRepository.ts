/**
 * HTTP implementation of MedtRepository against apps/api.
 * - HTTPS enforced (see validateApiUrl), bearer token from secure storage.
 * - Errors are mapped to RepositoryError with safe messages; nothing is
 *   silently swallowed, and request/response bodies are never logged.
 */
import NetInfo from '@react-native-community/netinfo';
import type {
  AdminHospitalDetail,
  AdminHospitalRow,
  ContactDetails,
  ListingChangeInput,
  PatientProfileInput,
  ConsultationRequestInput,
  Hospital,
  HospitalSearchQuery,
  Inquiry,
  InquirySummary,
  RequestExpectations,
  Review,
  ReviewReportInput,
  ReviewSubmissionInput,
  StatusChangeInput,
} from '@medt/shared';
import { demoControls } from '@/state/DemoControls';
import { RepositoryError, type RepositoryErrorKind } from './errors';
import type { DemoPersona, MedtRepository, Session } from './repository';
import { secureStorage, STORAGE_KEYS } from './secureStorage';

const STATUS_KIND: Record<number, RepositoryErrorKind> = {
  400: 'validation',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  429: 'rate_limited',
};

const TIMEOUT_MS = 15_000;

export function createHttpRepository(baseUrl: string): MedtRepository {
  async function request<T>(method: 'GET' | 'POST' | 'PUT', path: string, body?: unknown, { auth = true } = {}): Promise<T> {
    const net = await NetInfo.fetch();
    if (net.isConnected === false || demoControls.get().simulateOffline) {
      throw new RepositoryError('offline', 'You are offline.');
    }
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth) {
      const token = await secureStorage.get(STORAGE_KEYS.token);
      if (!token) throw new RepositoryError('unauthorized', 'Please sign in.');
      headers.Authorization = `Bearer ${token}`;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal });
    } catch {
      throw new RepositoryError('network', 'Could not reach MedT.');
    } finally {
      clearTimeout(timer);
    }
    const json = (await res.json().catch(() => null)) as (T & { message?: string; fields?: Record<string, string> }) | null;
    if (!res.ok) {
      if (res.status === 401) await clearSession();
      throw new RepositoryError(STATUS_KIND[res.status] ?? 'server', json?.message ?? 'Something went wrong.', json?.fields);
    }
    if (json === null) throw new RepositoryError('server', 'Unexpected response from MedT.');
    return json;
  }

  async function clearSession() {
    await secureStorage.remove(STORAGE_KEYS.token);
    await secureStorage.remove(STORAGE_KEYS.session);
  }

  const qs = (query: HospitalSearchQuery) => {
    const params = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0))
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(Array.isArray(v) ? v.join(',') : String(v))}`);
    return params.length ? `?${params.join('&')}` : '';
  };

  return {
    mode: 'api',
    getReference: () => request('GET', '/v1/reference', undefined, { auth: false }),
    searchHospitals: async (query) => (await request<{ results: Hospital[] }>('GET', `/v1/hospitals${qs(query)}`, undefined, { auth: false })).results,
    getHospital: (id) => request<{ hospital: Hospital; reviews: Review[] }>('GET', `/v1/hospitals/${encodeURIComponent(id)}`, undefined, { auth: false }),
    getRequestExpectations: () => request<RequestExpectations>('GET', '/v1/content/request-expectations', undefined, { auth: false }),

    async getSession() {
      const raw = await secureStorage.get(STORAGE_KEYS.session);
      return raw ? (JSON.parse(raw) as Session) : null;
    },
    async signIn(persona: DemoPersona) {
      // Pilot only: demo sign-in. Replace with OIDC (PKCE) before real users.
      const res = await request<{ token: string; user: { id: string; role: Session['role'] } }>('POST', '/v1/auth/demo-sign-in', { persona }, { auth: false });
      const session: Session = { userId: res.user.id, role: res.user.role, displayName: persona === 'admin' ? 'MedT listings team (demo)' : 'Demo patient' };
      await secureStorage.set(STORAGE_KEYS.token, res.token);
      await secureStorage.set(STORAGE_KEYS.session, JSON.stringify(session));
      return session;
    },
    async signInWithEmail(email: string) {
      const res = await request<{ token: string; user: { id: string; role: Session['role'] } }>('POST', '/v1/auth/demo-email-sign-in', { email }, { auth: false });
      const session: Session = { userId: res.user.id, role: res.user.role, displayName: email.trim().toLowerCase() };
      await secureStorage.set(STORAGE_KEYS.token, res.token);
      await secureStorage.set(STORAGE_KEYS.session, JSON.stringify(session));
      return session;
    },
    signOut: clearSession,
    getMyProfile: async () => (await request<{ profile: ContactDetails | null }>('GET', '/v1/patient/profile')).profile,
    saveMyProfile: async (input: PatientProfileInput) => (await request<{ profile: ContactDetails }>('PUT', '/v1/patient/profile', input)).profile,
    adminListHospitals: async () => (await request<{ hospitals: AdminHospitalRow[] }>('GET', '/v1/admin/hospitals')).hospitals,
    adminGetHospital: (id: string) => request<AdminHospitalDetail>('GET', `/v1/admin/hospitals/${encodeURIComponent(id)}`),
    adminChangeListing: (id: string, input: ListingChangeInput) => request<AdminHospitalRow>('POST', `/v1/admin/hospitals/${encodeURIComponent(id)}/listing`, input),

    getSavedHospitalIds: async () => (await request<{ hospitalIds: string[] }>('GET', '/v1/patient/saved-hospitals')).hospitalIds,
    setSavedHospitalIds: async (hospitalIds) => (await request<{ hospitalIds: string[] }>('PUT', '/v1/patient/saved-hospitals', { hospitalIds })).hospitalIds,

    submitConsultationRequest: async (input: ConsultationRequestInput) => (await request<{ inquiry: Inquiry }>('POST', '/v1/patient/inquiries', input)).inquiry,
    listMyInquiries: async () => (await request<{ inquiries: InquirySummary[] }>('GET', '/v1/patient/inquiries')).inquiries,
    getInquiry: async (id) => (await request<{ inquiry: Inquiry }>('GET', `/v1/inquiries/${encodeURIComponent(id)}`)).inquiry,
    changeInquiryStatus: async (id, change: StatusChangeInput) => (await request<{ inquiry: Inquiry }>('POST', `/v1/inquiries/${encodeURIComponent(id)}/status`, change)).inquiry,

    submitReview: async (input: ReviewSubmissionInput) => (await request<{ review: { id: string; moderation: string } }>('POST', '/v1/patient/reviews', input)).review,
    reportReview: async (id, input: ReviewReportInput) => {
      await request('POST', `/v1/reviews/${encodeURIComponent(id)}/report`, input);
    },

  };
}
