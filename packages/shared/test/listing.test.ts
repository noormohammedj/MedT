import { describe, expect, it } from 'vitest';
import {
  allowedListingActions,
  applyListingChange,
  computeListingSignals,
  createCounterIds,
  createDemoListings,
  DEMO_HOSPITALS,
  DEMO_REVIEWS,
  ListingError,
  listingChangeSchema,
  noteDelistedHospital,
  type Actor,
  type Inquiry,
} from '../src';

const admin: Actor = { id: 'usr_admin', role: 'admin', displayLabel: 'MedT listings team' };
const coordinator: Actor = { id: 'usr_coord', role: 'coordinator', displayLabel: 'MedT coordinator' };
const clock = { now: () => new Date('2026-12-08T10:00:00Z') };
const listings = createDemoListings(DEMO_HOSPITALS);

describe('hospital listings', () => {
  it('seeds one hospital waiting for review and the rest listed', () => {
    expect(listings.get('demo-h6')?.status).toBe('pending_review');
    expect(listings.get('demo-h1')?.status).toBe('listed');
  });

  it('lets only admins change a listing, records history, and audits codes only', () => {
    const input = listingChangeSchema.parse({ action: 'suspend', reason: 'low_ratings', note: 'Two 1-2 star reviews in a month; asked hospital to respond.' });
    expect(() => applyListingChange(listings.get('demo-h7')!, input, coordinator, createCounterIds(), clock)).toThrow(ListingError);
    const { listing, audit } = applyListingChange(listings.get('demo-h7')!, input, admin, createCounterIds(), clock);
    expect(listing.status).toBe('suspended');
    expect(listing.history.at(-1)).toMatchObject({ action: 'suspend', fromStatus: 'listed', toStatus: 'suspended', reason: 'low_ratings', actorId: 'usr_admin' });
    expect(audit[0]).toMatchObject({ action: 'listing.changed', resourceId: 'demo-h7', metadata: { action: 'suspend', reason: 'low_ratings' } });
    expect(JSON.stringify(audit)).not.toContain('asked hospital');
  });

  it('blocks impossible transitions and makes removal final', () => {
    const remove = listingChangeSchema.parse({ action: 'remove', reason: 'patient_complaints', note: 'Repeated complaints after suspension.' });
    const { listing } = applyListingChange(listings.get('demo-h7')!, remove, admin, createCounterIds(), clock);
    expect(allowedListingActions(listing.status)).toEqual([]);
    const reinstate = listingChangeSchema.parse({ action: 'reinstate', reason: 'issue_resolved' });
    expect(() => applyListingChange(listing, reinstate, admin, createCounterIds(), clock)).toThrow(/not possible/);
  });

  it('requires a note for negative decisions', () => {
    expect(listingChangeSchema.safeParse({ action: 'remove', reason: 'low_ratings', note: '' }).success).toBe(false);
    expect(listingChangeSchema.safeParse({ action: 'approve', reason: 'meets_criteria' }).success).toBe(true);
  });

  it('flags weak performance without deciding for the team', () => {
    const weak = DEMO_HOSPITALS.find((h) => h.id === 'demo-h7')!;
    const signals = computeListingSignals(weak, DEMO_REVIEWS, 2, 1, clock.now());
    expect(signals.averageRating).toBe(1.5);
    expect(signals.flags.join(' ')).toMatch(/below 3.5/);
    expect(signals.flags.join(' ')).toMatch(/96 hours/);
    expect(signals.flags.join(' ')).toMatch(/2 review reports/);
    const good = computeListingSignals(DEMO_HOSPITALS[0]!, DEMO_REVIEWS, 0, 0, clock.now());
    expect(good.flags).toEqual([]);
  });

  it('adds a patient-facing note to open inquiries when a hospital is delisted, but not to closed ones', () => {
    const hospital = DEMO_HOSPITALS.find((h) => h.id === 'demo-h7')!;
    const base = { hospitalIds: ['demo-h7'], timeline: [], updatedAt: '' } as unknown as Inquiry;
    const open = noteDelistedHospital({ ...base, status: 'awaiting_hospital_response' }, hospital, createCounterIds(), clock);
    expect(open?.timeline.at(-1)?.note).toMatch(/no longer accepting new patients/);
    expect(noteDelistedHospital({ ...base, status: 'closed' }, hospital, createCounterIds(), clock)).toBeNull();
  });
});
