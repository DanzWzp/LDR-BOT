import type { CouplePromise } from '@prisma/client';
import { prisma } from '../../db/client';

export const shortId = (id: string): string => id.slice(0, 6);

export async function addPromise(
  coupleId: string,
  createdBy: string,
  title: string,
  description: string | null,
  targetDate: Date | null,
): Promise<CouplePromise> {
  return prisma.couplePromise.create({
    data: { coupleId, createdBy, title, description, targetDate },
  });
}

export async function listActive(coupleId: string): Promise<CouplePromise[]> {
  return prisma.couplePromise.findMany({
    where: { coupleId, completed: false },
    orderBy: { createdAt: 'asc' },
  });
}

/** Find an active promise within a couple by its short id prefix. */
export async function findByShortId(
  coupleId: string,
  code: string,
): Promise<CouplePromise | null> {
  const wanted = code.trim().toLowerCase();
  const all = await prisma.couplePromise.findMany({ where: { coupleId } });
  return all.find((p) => p.id.toLowerCase().startsWith(wanted)) ?? null;
}

export interface ProgressResult {
  promise: CouplePromise;
  justCompleted: boolean;
}

export async function setProgress(
  promise: CouplePromise,
  rawProgress: number,
): Promise<ProgressResult> {
  const progress = Math.max(0, Math.min(100, Math.round(rawProgress)));
  const completed = progress >= 100;
  const justCompleted = completed && !promise.completed;
  const updated = await prisma.couplePromise.update({
    where: { id: promise.id },
    data: { progress, completed },
  });
  return { promise: updated, justCompleted };
}
