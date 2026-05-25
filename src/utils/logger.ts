import pino from 'pino';
import { env } from '../config/env';

// Pretty colourised logs only in local development; structured JSON elsewhere
// (prod + tests). This avoids spawning a pino-pretty worker thread under vitest.
const usePretty = env.NODE_ENV === 'development';

export const logger = pino({
  level: env.LOG_LEVEL,
  transport: usePretty
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:HH:MM:ss',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
});
