import { appConfig, validateApiUrl } from '@/lib/config';
import { createDemoRepository } from './demoRepository';
import { createHttpRepository } from './httpRepository';
import type { DemoSimulator, MedtRepository } from './repository';

export function createRepository(): MedtRepository & Partial<DemoSimulator> {
  if (appConfig.dataSource === 'api') {
    return createHttpRepository(validateApiUrl(appConfig.apiUrl, __DEV__));
  }
  return createDemoRepository();
}

export * from './repository';
export * from './errors';
