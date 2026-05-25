import type { Couple } from '@prisma/client';
import { prisma } from '../../db/client';
import { MILESTONE_DAYS } from '../../config/constants';
import { daysSince } from '../../utils/format';
import { translate } from '../../middleware/i18n';
import { notifyUser } from '../../services/notify';
import type { Language } from '../../config/constants';

export interface CoupleStats {
  diary: number;
  questions: number;
  moods: number;
}

/** Days the couple has been together (since anniversary, else since pairing). */
export function daysTogether(couple: Couple, now: Date = new Date()): number {
  const start = couple.anniversaryDate ?? couple.createdAt;
  return daysSince(start, now);
}

export async function getStats(coupleId: string): Promise<CoupleStats> {
  const [diary, questions, moods] = await Promise.all([
    prisma.diaryEntry.count({ where: { coupleId } }),
    prisma.questionAnswer.count({ where: { session: { coupleId } } }),
    prisma.moodLog.count({ where: { coupleId } }),
  ]);
  return { diary, questions, moods };
}

export async function setMeetup(coupleId: string, date: Date): Promise<void> {
  await prisma.couple.update({ where: { id: coupleId }, data: { nextMeetupDate: date } });
}

const milestoneType = (days: number): string => `DAYS_${days}`;

/** Pure: which milestone day-thresholds are newly reached. */
export function newMilestoneThresholds(days: number, achievedTypes: string[]): number[] {
  return MILESTONE_DAYS.filter(
    (threshold) => days >= threshold && !achievedTypes.includes(milestoneType(threshold)),
  );
}

/**
 * Detect milestones for a couple, persist them, and celebrate to both partners.
 * Returns the thresholds that were newly reached.
 */
export async function runMilestoneCheck(coupleId: string): Promise<number[]> {
  const couple = await prisma.couple.findUnique({ where: { id: coupleId } });
  if (!couple) return [];

  const days = daysTogether(couple);
  const existing = await prisma.milestone.findMany({ where: { coupleId } });
  const reached = newMilestoneThresholds(
    days,
    existing.map((m) => m.type),
  );
  if (reached.length === 0) return [];

  const users = [couple.user1Id, couple.user2Id];
  for (const threshold of reached) {
    await prisma.milestone.create({
      data: { coupleId, type: milestoneType(threshold), daysCount: threshold },
    });
    for (const userId of users) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const lang = (user?.language as Language | undefined) ?? 'id';
      await notifyUser(userId, translate(lang, 'miss.milestone', { days: threshold }));
    }
  }
  return reached;
}
