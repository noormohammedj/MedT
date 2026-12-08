import type { SupportedCurrency } from './reference';

/**
 * Indicative exchange rates. In the pilot these are fixed DEMO values, not
 * market data; replace with a dated rate feed before any real pilot. The UI
 * always labels converted amounts as estimates and shows `asOf`.
 */
export interface RateTable {
  base: 'INR';
  asOf: string;
  isDemo: boolean;
  /** Units of target currency per 1 INR. */
  rates: Record<SupportedCurrency, number>;
}

export const DEMO_RATES: RateTable = {
  base: 'INR',
  asOf: '2026-12-01',
  isDemo: true,
  rates: { INR: 1, SGD: 0.016, MYR: 0.053, IDR: 189, USD: 0.012 },
};

const SYMBOLS: Record<SupportedCurrency, string> = {
  INR: '₹',
  SGD: 'S$',
  MYR: 'RM',
  IDR: 'Rp',
  USD: 'US$',
};

export function formatMoney(amount: number, currency: SupportedCurrency): string {
  const rounded =
    currency === 'IDR' ? Math.round(amount / 1000) * 1000 : currency === 'INR' ? Math.round(amount / 100) * 100 : Math.round(amount);
  const grouped = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${SYMBOLS[currency]}${grouped}`;
}

export function convertFromInr(amountInr: number, to: SupportedCurrency, table: RateTable = DEMO_RATES): number {
  return amountInr * table.rates[to];
}

export function formatRange(minInr: number, maxInr: number, currency: SupportedCurrency, table: RateTable = DEMO_RATES): string {
  return `${formatMoney(convertFromInr(minInr, currency, table), currency)} – ${formatMoney(convertFromInr(maxInr, currency, table), currency)}`;
}
