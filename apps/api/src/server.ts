import { buildApp } from './app';
import { loadConfig } from './config';

const config = loadConfig();
const app = await buildApp(config);

if (config.NODE_ENV !== 'production') {
  app.log.warn('Running with in-memory storage and fictional demo data. Do not use real patient data.');
}

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error({ err: { message: (error as Error).message } }, 'failed to start');
  process.exit(1);
}
