import { CITIES, SPECIALTIES } from '@medt/shared';

export const specialtyName = (id: string | undefined) => SPECIALTIES.find((s) => s.id === id)?.name ?? 'Any specialty';
export const cityName = (id: string | undefined) => CITIES.find((c) => c.id === id)?.name ?? 'Any city';

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Format an ISO date-time in a given IANA zone, with the zone name shown. */
export function formatDateTime(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toUTCString();
  }
}

export function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatMonth(yyyyMm: string): string {
  const [y, m] = yyyyMm.split('-');
  try {
    return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(new Date(Number(y), Number(m) - 1, 1));
  } catch {
    return yyyyMm;
  }
}
