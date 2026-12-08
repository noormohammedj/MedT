import type { Hospital, HospitalSearchQuery } from './domain';

/** Lowest indicative price for the searched specialty, or across all ranges. */
export function lowestPriceInr(hospital: Hospital, specialtyId?: string): number | null {
  const ranges = hospital.priceRanges.filter((r) => !specialtyId || r.specialtyId === specialtyId);
  if (ranges.length === 0) return null;
  return Math.min(...ranges.map((r) => r.min));
}

/**
 * Pure search used by both the API and the in-app demo service, so results
 * match regardless of data source. "Recommended" is a transparent ordering
 * (verification, then rating count), not a paid placement.
 */
export function searchHospitals(hospitals: Hospital[], query: HospitalSearchQuery): Hospital[] {
  const text = query.text?.trim().toLowerCase();
  const results = hospitals.filter((h) => {
    if (query.specialtyId && !h.specialtyIds.includes(query.specialtyId)) return false;
    if (query.cityId && h.cityId !== query.cityId) return false;
    if (query.verifiedOnly && h.verification.status !== 'verified') return false;
    if (query.facilities?.length && !query.facilities.every((f) => h.facilities.includes(f))) return false;
    if (query.language && !h.languages.includes(query.language)) return false;
    if (query.maxBudgetInr !== undefined) {
      const lowest = lowestPriceInr(h, query.specialtyId);
      if (lowest === null || lowest > query.maxBudgetInr) return false;
    }
    if (text) {
      const haystack = [h.name, h.area, h.overview, ...h.doctors.map((d) => d.name)].join(' ').toLowerCase();
      if (!haystack.includes(text)) return false;
    }
    return true;
  });

  const verificationRank = { verified: 0, in_review: 1, not_verified: 2 } as const;
  const sort = query.sort ?? 'recommended';
  return [...results].sort((a, b) => {
    switch (sort) {
      case 'price_low':
        return (lowestPriceInr(a, query.specialtyId) ?? Infinity) - (lowestPriceInr(b, query.specialtyId) ?? Infinity);
      case 'rating':
        return (b.ratingSummary.average ?? 0) - (a.ratingSummary.average ?? 0);
      case 'response_time':
        return a.typicalResponseHours - b.typicalResponseHours;
      case 'recommended':
      default:
        return (
          verificationRank[a.verification.status] - verificationRank[b.verification.status] ||
          b.ratingSummary.count - a.ratingSummary.count
        );
    }
  });
}
