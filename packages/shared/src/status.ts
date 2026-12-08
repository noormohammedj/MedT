import type { ClosedReason, InquiryStatus, Role } from './domain';

export const INQUIRY_STATUSES: readonly InquiryStatus[] = [
  'draft',
  'submitted',
  'awaiting_hospital_response',
  'more_info_requested',
  'consultation_proposed',
  'patient_decision_pending',
  'closed',
] as const;

export const STATUS_LABELS: Record<InquiryStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  awaiting_hospital_response: 'Awaiting hospital response',
  more_info_requested: 'More information requested',
  consultation_proposed: 'Consultation proposed',
  patient_decision_pending: 'Patient decision pending',
  closed: 'Closed',
};

/** Plain-language explanation shown next to each status. */
export const STATUS_DESCRIPTIONS: Record<InquiryStatus, string> = {
  draft: 'Not sent yet. Nobody outside your account can see it.',
  submitted: 'Received by MedT. A coordinator will check it is complete and share it with the selected hospital.',
  awaiting_hospital_response: 'Shared with the hospital. Waiting for their international desk to reply.',
  more_info_requested: 'The hospital or coordinator needs a little more information before replying.',
  consultation_proposed: 'The hospital has suggested a consultation. Nothing is booked until you confirm.',
  patient_decision_pending: 'Waiting for the patient to decide. There is no obligation to go ahead.',
  closed: 'This inquiry is closed.',
};

export const CLOSED_REASON_LABELS: Record<ClosedReason, string> = {
  visit_completed: 'Visit completed',
  patient_declined: 'Patient decided not to proceed',
  hospital_declined: 'Hospital unable to help',
  withdrawn: 'Withdrawn',
  no_response: 'No response',
};

/** Visual tone for status pills. */
export type StatusTone = 'neutral' | 'info' | 'attention' | 'positive' | 'muted';

export const STATUS_TONES: Record<InquiryStatus, StatusTone> = {
  draft: 'muted',
  submitted: 'info',
  awaiting_hospital_response: 'info',
  more_info_requested: 'attention',
  consultation_proposed: 'positive',
  patient_decision_pending: 'attention',
  closed: 'neutral',
};

const ALLOWED: Record<InquiryStatus, InquiryStatus[]> = {
  draft: ['submitted', 'closed'],
  submitted: ['awaiting_hospital_response', 'more_info_requested', 'closed'],
  awaiting_hospital_response: ['more_info_requested', 'consultation_proposed', 'closed'],
  more_info_requested: ['submitted', 'awaiting_hospital_response', 'closed'],
  consultation_proposed: ['patient_decision_pending', 'closed'],
  patient_decision_pending: ['consultation_proposed', 'closed'],
  closed: [],
};

/**
 * Which transitions each role may perform. Owners (patient or broker) can only
 * submit, resubmit after a request for information, or withdraw. Hospital
 * staff and coordinators move the inquiry through review.
 */
const ROLE_TRANSITIONS: Record<Role, Partial<Record<InquiryStatus, InquiryStatus[]>>> = {
  // The listings team decides which hospitals are listed; it never handles inquiries.
  admin: {},
  patient: {
    draft: ['submitted', 'closed'],
    more_info_requested: ['submitted', 'closed'],
    submitted: ['closed'],
    awaiting_hospital_response: ['closed'],
    consultation_proposed: ['closed'],
    patient_decision_pending: ['closed'],
  },
  broker: {
    draft: ['submitted', 'closed'],
    more_info_requested: ['submitted', 'closed'],
    submitted: ['closed'],
    awaiting_hospital_response: ['closed'],
    consultation_proposed: ['closed'],
    patient_decision_pending: ['closed'],
  },
  hospital_staff: {
    awaiting_hospital_response: ['more_info_requested', 'consultation_proposed', 'closed'],
  },
  coordinator: ALLOWED,
};

export function isValidTransition(from: InquiryStatus, to: InquiryStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function canRoleTransition(role: Role, from: InquiryStatus, to: InquiryStatus): boolean {
  if (!isValidTransition(from, to)) return false;
  return ROLE_TRANSITIONS[role][from]?.includes(to) ?? false;
}

export function nextStatusesFor(role: Role, from: InquiryStatus): InquiryStatus[] {
  return (ROLE_TRANSITIONS[role][from] ?? []).filter((to) => isValidTransition(from, to));
}

/** Closed reasons each role may record. Only coordinators can mark a visit completed. */
export function closedReasonsFor(role: Role): ClosedReason[] {
  switch (role) {
    case 'coordinator':
      return ['visit_completed', 'patient_declined', 'hospital_declined', 'withdrawn', 'no_response'];
    case 'hospital_staff':
      return ['hospital_declined'];
    case 'patient':
    case 'broker':
      return ['withdrawn', 'patient_declined'];
    case 'admin':
      return [];
  }
}
