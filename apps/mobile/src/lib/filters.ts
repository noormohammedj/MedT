import type { SearchState } from '@/state/AppProvider';

/** Number of filters beyond the basic specialty/city choice. */
export function activeFilterCount(s: SearchState): number {
  return (
    (s.specialtyId ? 1 : 0) +
    (s.cityId ? 1 : 0) +
    (s.verifiedOnly ? 1 : 0) +
    (s.facilities?.length ?? 0) +
    (s.language ? 1 : 0) +
    (s.maxBudgetInr !== undefined ? 1 : 0)
  );
}
