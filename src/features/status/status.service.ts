import type { CurrentStatus, MoodLog } from '@prisma/client';
import { prisma } from '../../db/client';

export async function getCurrentStatus(userId: string): Promise<CurrentStatus | null> {
  return prisma.currentStatus.findUnique({ where: { userId } });
}

export async function setActivity(userId: string, activity: string): Promise<CurrentStatus> {
  return prisma.currentStatus.upsert({
    where: { userId },
    create: { userId, activity },
    update: { activity },
  });
}

export async function getLatestMood(userId: string): Promise<MoodLog | null> {
  return prisma.moodLog.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}
