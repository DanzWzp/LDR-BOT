import type { MoodLog } from '@prisma/client';
import { DateTime } from 'luxon';
import { prisma } from '../../db/client';
import comfortMessages from '../../data/comfort.json';

export async function logMood(
  userId: string,
  coupleId: string,
  scale: number,
  emoji: string,
): Promise<MoodLog> {
  return prisma.moodLog.create({ data: { userId, coupleId, scale, emoji } });
}

export async function setMoodNote(moodId: string, note: string): Promise<void> {
  await prisma.moodLog.update({ where: { id: moodId }, data: { note } });
}

export async function getRecentMoods(userId: string, days: number): Promise<MoodLog[]> {
  const since = DateTime.now().minus({ days }).toJSDate();
  return prisma.moodLog.findMany({
    where: { userId, createdAt: { gte: since } },
    orderBy: { createdAt: 'asc' },
  });
}

export async function countMoods(coupleId: string): Promise<number> {
  return prisma.moodLog.count({ where: { coupleId } });
}

/** Random comforting message for a partner who is feeling low. */
export function pickComfort(): string {
  const idx = Math.floor(Math.random() * comfortMessages.length);
  return comfortMessages[idx] ?? comfortMessages[0]!;
}

/** Render a per-user emoji sparkline of recent moods (most recent last). */
export function renderMoodChart(emojis: string[], max = 30): string {
  if (emojis.length === 0) return 'â';
  return emojis.slice(-max).join('');
}
