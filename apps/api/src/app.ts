import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { z, ZodError } from 'zod';
import {
  applyListingChange,
  brokerInquirySchema,
  computeListingSignals,
  createDemoListings,
  demoEmailSignInSchema,
  isPubliclyListed,
  ListingError,
  listingChangeSchema,
  noteDelistedHospital,
  patientProfileSchema,
  type AdminHospitalRow,
  changeStatus,
  CITIES,
  consultationRequestSchema,
  createBrokerInquiry,
  createCounterIds,
  createPatientInquiry,
  DEFAULT_REFERRAL_TERMS,
  DEFAULT_REQUEST_EXPECTATIONS,
  DEMO_HOSPITALS,
  DEMO_REVIEWS,
  fieldErrors,
  hospitalSearchQuerySchema,
  LifecycleError,
  reviewReportSchema,
  reviewSubmissionSchema,
  searchHospitals,
  SPECIALTIES,
  statusChangeSchema,
  systemClock,
  toSummary,
  type Actor,
  type Clock,
  type Facility,
  type Hospital,
  type IdGenerator,
  type InquiryStatus,
  type ClosedReason,
  type Role,
} from '@medt/shared';
import { DEMO_PERSONAS, demoPatientFromEmail, signToken, verifyToken, type Principal } from './auth';
import type { AppConfig } from './config';
import { canAccessInquiry, viewFor } from './policies';
import { createMemoryStore, type Store } from './store';

declare module 'fastify' {
  interface FastifyRequest {
    principal?: Principal;
  }
}

export interface AppDeps {
  store?: Store;
  hospitals?: Hospital[];
  ids?: IdGenerator;
  clock?: Clock;
  /** Logger destination, used by tests to assert nothing sensitive is logged. */
  logStream?: NodeJS.WritableStream;
}

class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const notFound = () => new HttpError(404, 'not_found', 'Not found.');

const ROLE_LABELS: Record<Role, string> = {
  patient: 'Patient',
  broker: 'Broker',
  coordinator: 'MedT coordinator',
  hospital_staff: 'Hospital international desk',
  admin: 'MedT listings team',
};

export async function buildApp(config: AppConfig, deps: AppDeps = {}): Promise<FastifyInstance> {
  const hospitals = deps.hospitals ?? DEMO_HOSPITALS;
  const store = deps.store ?? createMemoryStore(DEMO_REVIEWS, createDemoListings(hospitals));
  const ids = deps.ids ?? createCounterIds(Date.now() % 100000);
  const clock = deps.clock ?? systemClock;

  const app = Fastify({
    trustProxy: true,
    bodyLimit: 32 * 1024,
    logger: {
      level: config.NODE_ENV === 'test' ? 'info' : 'info',
      ...(deps.logStream ? { stream: deps.logStream } : {}),
      // Never log bodies, tokens or query strings (search text can be health-related).
      redact: ['req.headers.authorization', 'req.headers.cookie'],
      serializers: {
        req: (req) => ({ method: req.method, path: req.url.split('?')[0], id: req.id }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    },
  });

  await app.register(helmet);
  await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' });

  if (config.NODE_ENV === 'production') {
    app.addHook('onRequest', async (request) => {
      if (request.protocol !== 'https') throw new HttpError(400, 'https_required', 'HTTPS is required.');
    });
  }

  app.setErrorHandler((error: unknown, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({ error: 'validation_failed', message: 'Some details need attention.', fields: fieldErrors(error) });
    }
    if (error instanceof ListingError) {
      return reply.status(409).send({ error: 'conflict', message: error.message });
    }
    if (error instanceof LifecycleError) {
      const status = error.code === 'forbidden' ? 403 : 409;
      return reply.status(status).send({ error: error.code, message: error.message });
    }
    if (error instanceof HttpError) {
      return reply.status(error.statusCode).send({ error: error.code, message: error.message });
    }
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode === 429) {
      return reply.status(429).send({ error: 'rate_limited', message: 'Too many requests. Please wait a moment and try again.' });
    }
    if (statusCode && statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({ error: 'bad_request', message: 'The request could not be processed.' });
    }
    // Log the error type and stack only; never the request body.
    request.log.error({ err: { type: (error as Error)?.name, message: (error as Error)?.message, stack: (error as Error)?.stack } }, 'unhandled error');
    return reply.status(500).send({ error: 'internal', message: 'Something went wrong on our side. Please try again.' });
  });

  // ---------- auth helpers ----------
  function authenticate(request: FastifyRequest): Principal {
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    const principal = token ? verifyToken(token, config.AUTH_TOKEN_SECRET, clock.now().getTime()) : null;
    if (!principal) throw new HttpError(401, 'unauthenticated', 'Please sign in again.');
    request.principal = principal;
    return principal;
  }

  function requireRole(request: FastifyRequest, ...roles: Role[]): Principal {
    const principal = authenticate(request);
    if (!roles.includes(principal.role)) throw new HttpError(403, 'forbidden', 'This account cannot do that.');
    return principal;
  }

  const actorFor = (p: Principal): Actor => ({ id: p.sub, role: p.role, displayLabel: ROLE_LABELS[p.role] });

  /** Only hospitals the listings team has approved are visible to patients. */
  const isListed = (id: string) => isPubliclyListed(store.getListing(id));
  const listedHospitals = () => hospitals.filter((h) => isListed(h.id));

  function loadAccessibleInquiry(principal: Principal, id: string) {
    const inquiry = store.getInquiry(id);
    // Same 404 for "missing" and "not yours" so ids cannot be probed.
    if (!inquiry || !canAccessInquiry(principal, inquiry)) throw notFound();
    return inquiry;
  }

  const sensitive = { config: { rateLimit: { max: 10, timeWindow: '1 hour' } } };
  const signInLimit = { config: { rateLimit: { max: 20, timeWindow: '15 minutes' } } };

  // ---------- public ----------
  app.get('/v1/health', async () => ({ ok: true }));

  app.get('/v1/reference', async () => ({ specialties: SPECIALTIES, cities: CITIES }));

  app.get('/v1/hospitals', async (request) => {
    const query = hospitalSearchQuerySchema.parse(request.query);
    const results = searchHospitals(listedHospitals(), { ...query, facilities: query.facilities as Facility[] | undefined });
    return { results };
  });

  app.get<{ Params: { id: string } }>('/v1/hospitals/:id', async (request) => {
    const hospital = hospitals.find((h) => h.id === request.params.id);
    if (!hospital || !isListed(hospital.id)) throw notFound();
    return { hospital, reviews: store.listReviews(hospital.id) };
  });

  app.get('/v1/content/request-expectations', async () => DEFAULT_REQUEST_EXPECTATIONS);

  // ---------- auth ----------
  app.post('/v1/auth/demo-sign-in', signInLimit, async (request) => {
    if (!config.DEMO_AUTH_ENABLED) throw notFound();
    const { persona } = z.object({ persona: z.enum(Object.keys(DEMO_PERSONAS) as [keyof typeof DEMO_PERSONAS]) }).parse(request.body);
    const principal = DEMO_PERSONAS[persona];
    const token = signToken(principal, config.AUTH_TOKEN_SECRET, config.TOKEN_TTL_MINUTES, clock.now().getTime());
    store.appendAudit([
      { id: ids.next('aud'), at: clock.now().toISOString(), actorId: principal.sub, actorRole: principal.role, action: 'auth.sign_in', resourceId: principal.sub, metadata: { method: 'demo' } },
    ]);
    return { token, user: { id: principal.sub, role: principal.role }, expiresInMinutes: config.TOKEN_TTL_MINUTES };
  });

  app.post('/v1/auth/demo-email-sign-in', signInLimit, async (request) => {
    if (!config.DEMO_AUTH_ENABLED) throw notFound();
    const { email } = demoEmailSignInSchema.parse(request.body);
    const principal = demoPatientFromEmail(email, config.AUTH_TOKEN_SECRET);
    const token = signToken(principal, config.AUTH_TOKEN_SECRET, config.TOKEN_TTL_MINUTES, clock.now().getTime());
    store.appendAudit([
      { id: ids.next('aud'), at: clock.now().toISOString(), actorId: principal.sub, actorRole: 'patient', action: 'auth.sign_in', resourceId: principal.sub, metadata: { method: 'demo_email' } },
    ]);
    return { token, user: { id: principal.sub, role: principal.role }, expiresInMinutes: config.TOKEN_TTL_MINUTES };
  });

  // ---------- patient ----------
  app.get('/v1/patient/profile', async (request) => {
    const principal = requireRole(request, 'patient');
    return { profile: store.getProfile(principal.sub) ?? null };
  });

  app.put('/v1/patient/profile', sensitive, async (request) => {
    const principal = requireRole(request, 'patient');
    const profile = patientProfileSchema.parse(request.body);
    store.saveProfile(principal.sub, profile);
    store.appendAudit([{ id: ids.next('aud'), at: clock.now().toISOString(), actorId: principal.sub, actorRole: 'patient', action: 'profile.updated', resourceId: principal.sub, metadata: {} }]);
    return { profile };
  });

  app.post('/v1/patient/inquiries', sensitive, async (request, reply) => {
    const principal = requireRole(request, 'patient');
    const input = consultationRequestSchema.parse(request.body);
    const unknown = input.hospitalIds.filter((id) => !isListed(id));
    if (unknown.length) throw new HttpError(400, 'unknown_hospital', 'One of the selected hospitals is no longer available.');
    const { inquiry, audit } = createPatientInquiry(input, actorFor(principal), ids, clock);
    store.saveInquiry(inquiry);
    store.appendAudit(audit);
    request.log.info({ inquiryId: inquiry.id }, 'patient inquiry created');
    return reply.status(201).send({ inquiry });
  });

  app.get('/v1/patient/inquiries', async (request) => {
    const principal = requireRole(request, 'patient');
    return { inquiries: store.listInquiries((i) => i.ownerId === principal.sub).map(toSummary) };
  });

  app.get<{ Params: { id: string } }>('/v1/inquiries/:id', async (request) => {
    const principal = authenticate(request);
    return { inquiry: viewFor(principal, loadAccessibleInquiry(principal, request.params.id)) };
  });

  app.get('/v1/patient/saved-hospitals', async (request) => {
    const principal = requireRole(request, 'patient');
    return { hospitalIds: store.getSaved(principal.sub) };
  });

  app.put('/v1/patient/saved-hospitals', async (request) => {
    const principal = requireRole(request, 'patient');
    const { hospitalIds } = z.object({ hospitalIds: z.array(z.string().max(64)).max(50) }).parse(request.body);
    const valid = [...new Set(hospitalIds)].filter((id) => isListed(id));
    store.setSaved(principal.sub, valid);
    return { hospitalIds: valid };
  });

  app.post('/v1/patient/reviews', sensitive, async (request, reply) => {
    const principal = requireRole(request, 'patient');
    const input = reviewSubmissionSchema.parse(request.body);
    const inquiry = loadAccessibleInquiry(principal, input.inquiryId);
    if (inquiry.status !== 'closed' || inquiry.closedReason !== 'visit_completed' || !inquiry.hospitalIds.includes(input.hospitalId)) {
      throw new HttpError(409, 'review_not_allowed', 'Reviews open after a coordinator confirms your visit is complete.');
    }
    const review = {
      id: ids.next('rev'),
      hospitalId: input.hospitalId,
      authorDisplayName: input.displayName,
      authorCountry: inquiry.contact.countryOfResidence,
      rating: input.rating as 1 | 2 | 3 | 4 | 5,
      title: input.title,
      body: input.body,
      visitMonth: clock.now().toISOString().slice(0, 7),
      specialtyId: inquiry.specialtyId,
      visitConfirmed: true,
      moderation: 'pending' as const,
      isDemo: false,
    };
    store.saveReview(review);
    store.appendAudit([{ id: ids.next('aud'), at: clock.now().toISOString(), actorId: principal.sub, actorRole: 'patient', action: 'review.submitted', resourceId: review.id, metadata: { hospitalId: input.hospitalId } }]);
    return reply.status(201).send({ review: { id: review.id, moderation: review.moderation } });
  });

  app.post<{ Params: { id: string } }>('/v1/reviews/:id/report', sensitive, async (request, reply) => {
    const principal = authenticate(request);
    const input = reviewReportSchema.parse(request.body);
    if (!store.getReview(request.params.id)) throw notFound();
    store.appendAudit([{ id: ids.next('aud'), at: clock.now().toISOString(), actorId: principal.sub, actorRole: principal.role, action: 'review.reported', resourceId: request.params.id, metadata: { reason: input.reason } }]);
    return reply.status(202).send({ received: true });
  });

  // ---------- broker ----------
  app.get('/v1/broker/inquiries', async (request) => {
    const principal = requireRole(request, 'broker');
    return { inquiries: store.listInquiries((i) => i.channel === 'broker' && i.ownerId === principal.sub).map(toSummary) };
  });

  app.post('/v1/broker/inquiries', sensitive, async (request, reply) => {
    const principal = requireRole(request, 'broker');
    const input = brokerInquirySchema.parse(request.body);
    if (input.hospitalIds.some((id) => !isListed(id))) {
      throw new HttpError(400, 'unknown_hospital', 'The selected hospital is not available.');
    }
    const { inquiry, audit } = createBrokerInquiry(input, actorFor(principal), ids, clock);
    store.saveInquiry(inquiry);
    store.appendAudit(audit);
    request.log.info({ inquiryId: inquiry.id }, 'broker inquiry created');
    return reply.status(201).send({ inquiry });
  });

  app.get('/v1/broker/referral-terms', async (request) => {
    requireRole(request, 'broker');
    return DEFAULT_REFERRAL_TERMS;
  });

  // ---------- staff ----------
  app.get('/v1/staff/inquiries', async (request) => {
    const principal = requireRole(request, 'coordinator', 'hospital_staff');
    return { inquiries: store.listInquiries((i) => canAccessInquiry(principal, i)).map(toSummary) };
  });

  app.post<{ Params: { id: string } }>('/v1/staff/inquiries/:id/appointment', async (request) => {
    const principal = requireRole(request, 'coordinator', 'hospital_staff');
    const inquiry = loadAccessibleInquiry(principal, request.params.id);
    const input = z
      .object({
        hospitalId: z.string(),
        startsAt: z.iso.datetime({ offset: true }),
        timeZone: z.string().min(3).max(64),
        kind: z.enum(['video_consultation', 'in_person_consultation']),
      })
      .parse(request.body);
    if (!inquiry.hospitalIds.includes(input.hospitalId)) throw new HttpError(400, 'unknown_hospital', 'Hospital is not part of this inquiry.');
    if (principal.role === 'hospital_staff' && principal.hospitalId !== input.hospitalId) throw notFound();
    const at = clock.now().toISOString();
    const next = {
      ...inquiry,
      confirmedAppointment: { ...input, confirmedBy: principal.role === 'coordinator' ? ('coordinator' as const) : ('hospital' as const), confirmedAt: at },
      updatedAt: at,
      timeline: [...inquiry.timeline, { id: ids.next('evt'), at, actor: { id: principal.sub, role: principal.role, displayLabel: ROLE_LABELS[principal.role] }, type: 'note' as const, note: 'Consultation time confirmed.' }],
    };
    store.saveInquiry(next);
    store.appendAudit([{ id: ids.next('aud'), at, actorId: principal.sub, actorRole: principal.role, action: 'inquiry.status_changed', resourceId: inquiry.id, metadata: { appointment: 'confirmed' } }]);
    return { inquiry: viewFor(principal, next) };
  });

  // ---------- MedT listings team (admin) ----------
  const adminLimit = { config: { rateLimit: { max: 60, timeWindow: '15 minutes' } } };

  function adminRow(hospitalId: string): AdminHospitalRow {
    const hospital = hospitals.find((h) => h.id === hospitalId);
    const listing = store.getListing(hospitalId);
    if (!hospital || !listing) throw notFound();
    const reviewIds = new Set(store.listReviews(hospital.id).map((r) => r.id));
    const reportCount = store.listAudit().filter((a) => a.action === 'review.reported' && reviewIds.has(a.resourceId)).length;
    const openInquiries = store.listInquiries((i) => i.hospitalIds.includes(hospital.id) && i.status !== 'closed' && i.status !== 'draft').length;
    return {
      hospital: { id: hospital.id, name: hospital.name, cityId: hospital.cityId, specialtyIds: hospital.specialtyIds, isDemo: hospital.isDemo },
      listing,
      signals: computeListingSignals(hospital, store.listReviews(hospital.id), reportCount, openInquiries, clock.now()),
    };
  }

  app.get('/v1/admin/hospitals', async (request) => {
    requireRole(request, 'admin');
    return { hospitals: hospitals.map((h) => adminRow(h.id)) };
  });

  app.get<{ Params: { id: string } }>('/v1/admin/hospitals/:id', async (request) => {
    requireRole(request, 'admin');
    return { ...adminRow(request.params.id), reviews: store.listReviews(request.params.id) };
  });

  app.post<{ Params: { id: string } }>('/v1/admin/hospitals/:id/listing', adminLimit, async (request) => {
    const principal = requireRole(request, 'admin');
    const hospital = hospitals.find((h) => h.id === request.params.id);
    const current = store.getListing(request.params.id);
    if (!hospital || !current) throw notFound();
    const input = listingChangeSchema.parse(request.body);
    const { listing, audit } = applyListingChange(current, input, actorFor(principal), ids, clock);
    store.saveListing(listing);
    store.appendAudit(audit);
    if (listing.status === 'suspended' || listing.status === 'removed') {
      for (const inquiry of store.listInquiries((i) => i.hospitalIds.includes(hospital.id))) {
        const next = noteDelistedHospital(inquiry, hospital, ids, clock);
        if (next) store.saveInquiry(next);
      }
    }
    request.log.info({ hospitalId: hospital.id, toStatus: listing.status }, 'listing changed');
    return adminRow(hospital.id);
  });

  // ---------- shared: status changes (owner or staff) ----------
  app.post<{ Params: { id: string } }>('/v1/inquiries/:id/status', async (request) => {
    const principal = authenticate(request);
    const inquiry = loadAccessibleInquiry(principal, request.params.id);
    const input = statusChangeSchema.parse(request.body);
    const { inquiry: next, audit } = changeStatus(
      inquiry,
      { toStatus: input.toStatus as InquiryStatus, closedReason: input.closedReason as ClosedReason | undefined, note: input.note },
      actorFor(principal),
      ids,
      clock,
    );
    store.saveInquiry(next);
    store.appendAudit(audit);
    return { inquiry: viewFor(principal, next) };
  });

  return app;
}

