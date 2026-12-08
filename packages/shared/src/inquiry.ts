import type {
  AuditEvent,
  Inquiry,
  InquiryStatus,
  InquirySummary,
  Role,
  TimelineEvent,
} from './domain';
import type { BrokerInquiry, ConsultationRequest } from './schemas';
import { canRoleTransition, closedReasonsFor, STATUS_LABELS } from './status';
import type { ClosedReason } from './domain';

/**
 * Pure inquiry lifecycle functions used by the API (authoritative) and by the
 * in-app demo service. They take already-validated input and an authenticated
 * actor, and return the new inquiry state plus audit events. Authorization of
 * *who* may touch *which* inquiry is the caller's job (see API policies).
 */

export interface Actor {
  id: string;
  role: Role;
  /** Non-identifying label for timelines, e.g. "You", "Broker", "MedT coordinator". */
  displayLabel: string;
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(prefix: string): string;
}

export const systemClock: Clock = { now: () => new Date() };

export function createCounterIds(start = 1): IdGenerator {
  let n = start;
  return { next: (prefix) => `${prefix}_${(n++).toString(36).padStart(6, '0')}` };
}

export function initials(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function toSummary(inquiry: Inquiry): InquirySummary {
  return {
    id: inquiry.id,
    reference: inquiry.reference,
    status: inquiry.status,
    closedReason: inquiry.closedReason,
    patientInitials: initials(inquiry.contact.fullName),
    specialtyId: inquiry.specialtyId,
    hospitalIds: inquiry.hospitalIds,
    requestCoordinatorAssistance: inquiry.requestCoordinatorAssistance,
    hasConfirmedAppointment: Boolean(inquiry.confirmedAppointment),
    updatedAt: inquiry.updatedAt,
  };
}

function reference(id: string): string {
  return `MT-${id.slice(-6).toUpperCase()}`;
}

function audit(ids: IdGenerator, at: string, actor: Actor, action: AuditEvent['action'], resourceId: string, metadata: Record<string, string> = {}): AuditEvent {
  return { id: ids.next('aud'), at, actorId: actor.id, actorRole: actor.role, action, resourceId, metadata };
}

function timeline(ids: IdGenerator, at: string, actor: Actor, event: Omit<TimelineEvent, 'id' | 'at' | 'actor'>): TimelineEvent {
  return { id: ids.next('evt'), at, actor: { id: actor.id, role: actor.role, displayLabel: actor.displayLabel }, ...event };
}

export interface LifecycleResult {
  inquiry: Inquiry;
  audit: AuditEvent[];
}

export function createPatientInquiry(input: ConsultationRequest, actor: Actor, ids: IdGenerator, clock: Clock = systemClock): LifecycleResult {
  if (actor.role !== 'patient') throw new LifecycleError('forbidden', 'Only patients can create patient inquiries.');
  const at = clock.now().toISOString();
  const id = ids.next('inq');
  const events: TimelineEvent[] = [
    timeline(ids, at, actor, { type: 'created', toStatus: 'submitted' }),
    timeline(ids, at, actor, { type: 'consent_recorded', note: consentNote(input.hospitalIds.length, input.consent.shareWithCoordinator) }),
  ];
  const inquiry: Inquiry = {
    id,
    reference: reference(id),
    channel: 'patient_app',
    ownerId: actor.id,
    status: 'submitted',
    contact: input.contact,
    specialtyId: input.specialtyId,
    hospitalIds: input.hospitalIds,
    requestCoordinatorAssistance: input.requestCoordinatorAssistance,
    travelTimeframe: input.travelTimeframe,
    tripHelp: [...new Set(input.tripHelp)],
    inquiryText: input.inquiryText,
    patientConsent: { ...input.consent, consentedAt: at },
    confirmedTravel: [],
    timeline: events,
    createdAt: at,
    updatedAt: at,
  };
  return {
    inquiry,
    audit: [
      audit(ids, at, actor, 'inquiry.created', id, { channel: 'patient_app' }),
      audit(ids, at, actor, 'consent.recorded', id, {
        consentTextVersion: input.consent.consentTextVersion,
        shareWithSelectedHospitals: String(input.consent.shareWithSelectedHospitals),
        shareWithCoordinator: String(input.consent.shareWithCoordinator),
      }),
      ...input.hospitalIds.map((hospitalId) => audit(ids, at, actor, 'inquiry.shared', id, { hospitalId })),
    ],
  };
}

export function createBrokerInquiry(input: BrokerInquiry, actor: Actor, ids: IdGenerator, clock: Clock = systemClock): LifecycleResult {
  if (actor.role !== 'broker') throw new LifecycleError('forbidden', 'Only brokers can create broker inquiries.');
  const at = clock.now().toISOString();
  const id = ids.next('inq');
  const status: InquiryStatus = input.saveAsDraft ? 'draft' : 'submitted';
  const events: TimelineEvent[] = [
    timeline(ids, at, actor, { type: 'created', toStatus: 'draft' }),
    timeline(ids, at, actor, {
      type: 'consent_recorded',
      note: `Broker recorded patient consent (${input.consent.method.replace(/_/g, ' ')}).`,
    }),
  ];
  if (status === 'submitted') {
    events.push(timeline(ids, at, actor, { type: 'status_changed', fromStatus: 'draft', toStatus: 'submitted' }));
  }
  const { saveAsDraft: _ignored, consent, ...rest } = input;
  const inquiry: Inquiry = {
    id,
    reference: reference(id),
    channel: 'broker',
    ownerId: actor.id,
    status,
    contact: rest.contact,
    specialtyId: rest.specialtyId,
    destinationCityId: rest.destinationCityId,
    hospitalIds: rest.hospitalIds,
    requestCoordinatorAssistance: rest.requestCoordinatorAssistance,
    travelTimeframe: rest.travelTimeframe,
    tripHelp: [],
    inquiryText: rest.inquiryText,
    brokerConsent: consent,
    confirmedTravel: [],
    timeline: events,
    createdAt: at,
    updatedAt: at,
  };
  const auditEvents = [
    audit(ids, at, actor, 'inquiry.created', id, { channel: 'broker', status }),
    audit(ids, at, actor, 'consent.recorded', id, { method: consent.method, consentTextVersion: consent.consentTextVersion }),
  ];
  if (status === 'submitted') {
    auditEvents.push(...sharedEvents(ids, at, actor, inquiry));
  }
  return { inquiry, audit: auditEvents };
}

function sharedEvents(ids: IdGenerator, at: string, actor: Actor, inquiry: Inquiry): AuditEvent[] {
  if (inquiry.hospitalIds.length === 0) {
    return [audit(ids, at, actor, 'inquiry.shared', inquiry.id, { target: 'coordinator' })];
  }
  return inquiry.hospitalIds.map((hospitalId) => audit(ids, at, actor, 'inquiry.shared', inquiry.id, { hospitalId }));
}

export class LifecycleError extends Error {
  constructor(
    public readonly code: 'forbidden' | 'invalid_transition' | 'invalid_reason',
    message: string,
  ) {
    super(message);
    this.name = 'LifecycleError';
  }
}

export function changeStatus(
  inquiry: Inquiry,
  change: { toStatus: InquiryStatus; closedReason?: ClosedReason; note?: string },
  actor: Actor,
  ids: IdGenerator,
  clock: Clock = systemClock,
): LifecycleResult {
  const from = inquiry.status;
  if (!canRoleTransition(actor.role, from, change.toStatus)) {
    throw new LifecycleError(
      'invalid_transition',
      `${STATUS_LABELS[from]} cannot be changed to ${STATUS_LABELS[change.toStatus]} by this account.`,
    );
  }
  if (change.toStatus === 'closed') {
    if (!change.closedReason || !closedReasonsFor(actor.role).includes(change.closedReason)) {
      throw new LifecycleError('invalid_reason', 'This account cannot close an inquiry for that reason.');
    }
  }
  const at = clock.now().toISOString();
  const next: Inquiry = {
    ...inquiry,
    status: change.toStatus,
    closedReason: change.toStatus === 'closed' ? change.closedReason : undefined,
    updatedAt: at,
    timeline: [
      ...inquiry.timeline,
      timeline(ids, at, actor, { type: 'status_changed', fromStatus: from, toStatus: change.toStatus, note: change.note }),
    ],
  };
  const events = [
    audit(ids, at, actor, 'inquiry.status_changed', inquiry.id, {
      from,
      to: change.toStatus,
      ...(change.closedReason ? { closedReason: change.closedReason } : {}),
    }),
  ];
  if (from === 'draft' && change.toStatus === 'submitted') events.push(...sharedEvents(ids, at, actor, next));
  return { inquiry: next, audit: events };
}

function consentNote(hospitalCount: number, coordinator: boolean): string {
  const target = hospitalCount === 1 ? '1 selected hospital' : `${hospitalCount} selected hospitals`;
  return `Consent given to share with ${hospitalCount > 0 ? target : 'no hospital yet'}${coordinator ? ' and MedT coordinators' : ''}.`;
}
