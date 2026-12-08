import type { Inquiry } from '@medt/shared';
import type { Principal } from './auth';

/**
 * Server-side access rules. Every inquiry read or write goes through these;
 * hiding screens in the app is not authorization.
 */
export function canAccessInquiry(principal: Principal, inquiry: Inquiry): boolean {
  switch (principal.role) {
    case 'patient':
    case 'broker':
      return inquiry.ownerId === principal.sub;
    case 'hospital_staff':
      return (
        inquiry.status !== 'draft' &&
        principal.hospitalId !== undefined &&
        inquiry.hospitalIds.includes(principal.hospitalId)
      );
    case 'coordinator':
      return inquiry.status !== 'draft';
    case 'admin':
      // The listings team manages hospitals, not patient inquiries.
      return false;
  }
}

/**
 * Coordinators see contact details and inquiry text only when the patient
 * allowed it (patient app) or the broker submitted with recorded consent.
 * Otherwise they get an operational view so they can still route the inquiry.
 */
export function viewFor(principal: Principal, inquiry: Inquiry): Inquiry {
  if (principal.role !== 'coordinator') return inquiry;
  const allowed = inquiry.channel === 'broker' || inquiry.patientConsent?.shareWithCoordinator === true;
  if (allowed) return inquiry;
  return {
    ...inquiry,
    inquiryText: '[Not shared with coordinators by patient choice]',
    contact: {
      ...inquiry.contact,
      fullName: '[Withheld]',
      email: '[Withheld]',
      phone: { countryCode: inquiry.contact.phone.countryCode, number: '[Withheld]' },
    },
  };
}
