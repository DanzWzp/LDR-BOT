import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

// Singleton Prisma client. In dev (tsx watch) we cache on globalThis so hot
// reloads don't exhaust the connection pool with new clients.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
