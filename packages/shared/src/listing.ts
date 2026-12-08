/**
 * Hospital listing decisions by the MedT listings team (role `admin`).
 *
 * Only `listed` hospitals appear to patients. Every change needs a reason,
 * is kept in the listing history, and produces an audit event with ids and
 * codes only (no free-text notes, no patient data).
 */
import { z } from 'zod';
import type { AuditEvent, Hospital, Inquiry, Review, TimelineEvent } from './domain';
import { systemClock, type Actor, type Clock, type IdGenerator } from './inquiry';

export type ListingStatus = 'pending_review' | 'listed' | 'suspended' | 'removed' | 'rejected';
export type ListingAction = 'approve' | 'reject' | 'suspend' | 'reinstate' | 'remove';

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  pending_review: 'Needs review',
  listed: 'Listed',
  suspended: 'Suspended',
  removed: 'Removed',
  rejected: 'Not approved',
};

export const LISTING_ACTION_LABELS: Record<ListingAction, string> = {
  approve: 'Approve and list',
  reject: 'Do not approve',
  suspend: 'Suspend listing',
  reinstate: 'Reinstate listing',
  remove: 'Remove from MedT',
};

/** Allowed transitions. `removed` is final: a hospital must apply again. */
export const LISTING_TRANSITIONS: Record<ListingStatus, Partial<Record<ListingAction, ListingStatus>>> = {
  pending_review: { approve: 'listed', reject: 'rejected' },
  rejected: { approve: 'listed' },
  listed: { suspend: 'suspended', remove: 'removed' },
  suspended: { reinstate: 'listed', remove: 'removed' },
  removed: {},
};

export function allowedListingActions(status: ListingStatus): ListingAction[] {
  return Object.keys(LISTING_TRANSITIONS[status]) as ListingAction[];
}

export const LISTING_REASON_LABELS = {
  meets_criteria: 'Meets listing criteria',
  issue_resolved: 'Issue resolved',
  low_ratings: 'Low patient ratings',
  patient_complaints: 'Patient complaints or reports',
  slow_responses: 'Slow responses to inquiries',
  inaccurate_listing: 'Inaccurate listing or prices',
  verification_failed: 'Verification failed or documents expired',
  partner_request: 'Hospital asked to leave',
  other: 'Other',
} as const;
export type ListingReason = keyof typeof LISTING_REASON_LABELS;

const NEGATIVE_ACTIONS: ListingAction[] = ['reject', 'suspend', 'remove'];

export const listingChangeSchema = z
  .object({
    action: z.enum(['approve', 'reject', 'suspend', 'reinstate', 'remove']),
    reason: z.enum(Object.keys(LISTING_REASON_LABELS) as [ListingReason, ...ListingReason[]], { error: 'Choose a reason.' }),
    /** Internal note for the listings team. Must not contain patient details. */
    note: z.string().trim().max(500, 'Keep the note under 500 characters.').default(''),
  })
  .superRefine((value, ctx) => {
    if (NEGATIVE_ACTIONS.includes(value.action) && value.note.length < 10) {
      ctx.addIssue({ code: 'custom', path: ['note'], message: 'Add a short note (at least 10 characters) explaining this decision.' });
    }
  });
export type ListingChangeInput = z.input<typeof listingChangeSchema>;

export interface ListingHistoryEntry {
  at: string;
  actorId: string;
  action: ListingAction | 'applied';
  fromStatus: ListingStatus | null;
  toStatus: ListingStatus;
  reason?: ListingReason;
  note?: string;
}

export interface Listing {
  hospitalId: string;
  status: ListingStatus;
  updatedAt: string;
  history: ListingHistoryEntry[];
}

export class ListingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ListingError';
  }
}

export interface ListingChangeResult {
  listing: Listing;
  audit: AuditEvent[];
}

export function applyListingChange(
  listing: Listing,
  input: z.output<typeof listingChangeSchema>,
  actor: Actor,
  ids: IdGenerator,
  clock: Clock = systemClock,
): ListingChangeResult {
  if (actor.role !== 'admin') throw new ListingError('Only the MedT listings team can change listings.');
  const to = LISTING_TRANSITIONS[listing.status][input.action];
  if (!to) throw new ListingError(`"${LISTING_ACTION_LABELS[input.action]}" is not possible while the listing is ${LISTING_STATUS_LABELS[listing.status].toLowerCase()}.`);
  const at = clock.now().toISOString();
  return {
    listing: {
      ...listing,
      status: to,
      updatedAt: at,
      history: [...listing.history, { at, actorId: actor.id, action: input.action, fromStatus: listing.status, toStatus: to, reason: input.reason, note: input.note || undefined }],
    },
    audit: [
      {
        id: ids.next('aud'),
        at,
        actorId: actor.id,
        actorRole: actor.role,
        action: 'listing.changed',
        resourceId: listing.hospitalId,
        // Codes only: the free-text note stays in the listing history.
        metadata: { action: input.action, fromStatus: listing.status, toStatus: to, reason: input.reason },
      },
    ],
  };
}

export const isPubliclyListed = (listing: Listing | undefined) => listing?.status === 'listed';

/**
 * When a hospital stops being listed, open inquiries that include it stay
 * with the patient, but get a timeline note so the patient and coordinator
 * know to look at alternatives. Closed inquiries and drafts are untouched.
 */
export function noteDelistedHospital(inquiry: Inquiry, hospital: Hospital, ids: IdGenerator, clock: Clock = systemClock): Inquiry | null {
  if (!inquiry.hospitalIds.includes(hospital.id)) return null;
  if (inquiry.status === 'closed' || inquiry.status === 'draft') return null;
  const at = clock.now().toISOString();
  const event: TimelineEvent = {
    id: ids.next('evt'),
    at,
    actor: { id: 'system', role: 'system', displayLabel: 'MedT' },
    type: 'note',
    note: `${hospital.name} is no longer accepting new patients through MedT. Your coordinator will contact you about other options. Nothing you already agreed with the hospital has been cancelled by MedT.`,
  };
  return { ...inquiry, updatedAt: at, timeline: [...inquiry.timeline, event] };
}

// ---------- performance signals ----------

export interface ListingSignals {
  averageRating: number | null;
  reviewCount: number;
  lowRatingCount: number;
  reportCount: number;
  typicalResponseHours: number;
  openInquiries: number;
  verification: Hospital['verification']['status'];
  /** Plain-language warnings for the listings team. Not automatic decisions. */
  flags: string[];
}

export const SIGNAL_THRESHOLDS = { lowAverage: 3.5, slowResponseHours: 72, reports: 2, staleMonths: 6 } as const;

export function computeListingSignals(
  hospital: Hospital,
  reviews: Review[],
  reportCount: number,
  openInquiries: number,
  now: Date = new Date(),
): ListingSignals {
  const published = reviews.filter((r) => r.hospitalId === hospital.id && r.moderation === 'published');
  const averageRating = published.length ? Math.round((published.reduce((a, r) => a + r.rating, 0) / published.length) * 10) / 10 : null;
  const lowRatingCount = published.filter((r) => r.rating <= 2).length;
  const flags: string[] = [];
  if (averageRating !== null && averageRating < SIGNAL_THRESHOLDS.lowAverage) flags.push(`Average rating ${averageRating} is below ${SIGNAL_THRESHOLDS.lowAverage}`);
  if (lowRatingCount >= 2) flags.push(`${lowRatingCount} reviews rated 2 stars or lower`);
  if (hospital.typicalResponseHours > SIGNAL_THRESHOLDS.slowResponseHours) flags.push(`Replies take about ${hospital.typicalResponseHours} hours`);
  if (reportCount >= SIGNAL_THRESHOLDS.reports) flags.push(`${reportCount} review reports from patients`);
  if (hospital.verification.status === 'not_verified') flags.push('Documents not verified by MedT');
  const newest = hospital.priceRanges.map((p) => p.lastUpdated).sort().at(-1);
  if (newest) {
    const months = (now.getTime() - new Date(newest).getTime()) / (30 * 86_400_000);
    if (months > SIGNAL_THRESHOLDS.staleMonths) flags.push('Prices not updated in over 6 months');
  }
  return {
    averageRating,
    reviewCount: published.length,
    lowRatingCount,
    reportCount,
    typicalResponseHours: hospital.typicalResponseHours,
    openInquiries,
    verification: hospital.verification.status,
    flags,
  };
}

/** Row for the admin list: listing state plus signals. No patient data. */
export interface AdminHospitalRow {
  hospital: Pick<Hospital, 'id' | 'name' | 'cityId' | 'specialtyIds' | 'isDemo'>;
  listing: Listing;
  signals: ListingSignals;
}

export interface AdminHospitalDetail extends AdminHospitalRow {
  reviews: Review[];
}

// ---------- seed ----------

const SEED_AT = '2026-11-01T09:00:00.000Z';
const seedListing = (hospitalId: string, status: ListingStatus): Listing => ({
  hospitalId,
  status,
  updatedAt: SEED_AT,
  history:
    status === 'pending_review'
      ? [{ at: SEED_AT, actorId: 'system', action: 'applied', fromStatus: null, toStatus: 'pending_review' }]
      : [
          { at: '2026-09-01T09:00:00.000Z', actorId: 'system', action: 'applied', fromStatus: null, toStatus: 'pending_review' },
          { at: SEED_AT, actorId: 'usr_demo_admin', action: 'approve', fromStatus: 'pending_review', toStatus: status, reason: 'meets_criteria' },
        ],
});

/** DEMO: initial listing states. demo-h6 is waiting for review. */
export function createDemoListings(hospitals: Hospital[]): Map<string, Listing> {
  return new Map(hospitals.map((h) => [h.id, seedListing(h.id, h.id === 'demo-h6' ? 'pending_review' : 'listed')]));
}
