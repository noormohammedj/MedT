import type { ListingAction, ListingReason, ListingStatus } from '@medt/shared';

export const STATUS_TONE: Record<ListingStatus, 'neutral' | 'primary' | 'success' | 'accent'> = {
  pending_review: 'primary',
  listed: 'success',
  suspended: 'accent',
  removed: 'neutral',
  rejected: 'neutral',
};

export const ACTION_CONSEQUENCE: Record<ListingAction, string> = {
  approve: 'Patients will see this hospital in search and can send it inquiries.',
  reject: 'The hospital stays hidden from patients. It can be approved later if things change.',
  suspend:
    'Hidden from search and new inquiries straight away. Patients with open inquiries get a note in their journey and a coordinator follows up. You can reinstate it later.',
  reinstate: 'The hospital becomes visible to patients again.',
  remove:
    'Permanent. Hidden from search, and the hospital must apply again to come back. Patients with open inquiries get a note in their journey and a coordinator follows up.',
};

export const ACTION_REASONS: Record<ListingAction, ListingReason[]> = {
  approve: ['meets_criteria', 'issue_resolved', 'other'],
  reinstate: ['issue_resolved', 'meets_criteria', 'other'],
  reject: ['verification_failed', 'inaccurate_listing', 'other'],
  suspend: ['low_ratings', 'patient_complaints', 'slow_responses', 'inaccurate_listing', 'verification_failed', 'other'],
  remove: ['low_ratings', 'patient_complaints', 'slow_responses', 'inaccurate_listing', 'verification_failed', 'partner_request', 'other'],
};

export const NEGATIVE: ListingAction[] = ['reject', 'suspend', 'remove'];
