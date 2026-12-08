import type { AuditEvent, Inquiry, Review } from '@medt/shared';

/**
 * Storage interface. The pilot uses memory; a real deployment needs an
 * encrypted database with backups, retention jobs and row-level ownership.
 */
export interface Store {
  getInquiry(id: string): Inquiry | undefined;
  saveInquiry(inquiry: Inquiry): void;
  listInquiries(predicate: (inquiry: Inquiry) => boolean): Inquiry[];
  appendAudit(events: AuditEvent[]): void;
  listAudit(): readonly AuditEvent[];
  getSaved(userId: string): string[];
  setSaved(userId: string, hospitalIds: string[]): void;
  saveReview(review: Review): void;
  getReview(id: string): Review | undefined;
  listReviews(hospitalId: string): Review[];
}

export function createMemoryStore(seedReviews: Review[] = []): Store {
  const inquiries = new Map<string, Inquiry>();
  const audit: AuditEvent[] = [];
  const saved = new Map<string, string[]>();
  const reviews = new Map(seedReviews.map((r) => [r.id, r]));
  return {
    getInquiry: (id) => inquiries.get(id),
    saveInquiry: (inquiry) => void inquiries.set(inquiry.id, inquiry),
    listInquiries: (predicate) =>
      [...inquiries.values()].filter(predicate).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    appendAudit: (events) => void audit.push(...events),
    listAudit: () => audit,
    getSaved: (userId) => saved.get(userId) ?? [],
    setSaved: (userId, ids) => void saved.set(userId, ids),
    saveReview: (review) => void reviews.set(review.id, review),
    getReview: (id) => reviews.get(id),
    listReviews: (hospitalId) => [...reviews.values()].filter((r) => r.hospitalId === hospitalId && r.moderation === 'published'),
  };
}
