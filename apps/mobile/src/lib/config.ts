/**
 * Public runtime configuration. EXPO_PUBLIC_* variables are inlined into the
 * bundle, so they must never contain secrets.
 */
export type DataSource = 'demo' | 'api';

function readDataSource(): DataSource {
  const raw = process.env.EXPO_PUBLIC_DATA_SOURCE;
  return raw === 'api' ? 'api' : 'demo';
}

const LOCAL_HOSTS = /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/;

export function validateApiUrl(url: string | undefined, isDev: boolean): string {
  if (!url) throw new Error('EXPO_PUBLIC_API_URL is not set. Set it, or use EXPO_PUBLIC_DATA_SOURCE=demo.');
  const trimmed = url.replace(/\/+$/, '');
  if (trimmed.startsWith('https://')) return trimmed;
  if (isDev && LOCAL_HOSTS.test(trimmed)) return trimmed;
  throw new Error('EXPO_PUBLIC_API_URL must use https:// (plain http is only allowed for localhost during development).');
}

export const appConfig = {
  dataSource: readDataSource(),
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
};
