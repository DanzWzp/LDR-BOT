import { type DiaryEntry, MediaType } from '@prisma/client';
import { DateTime } from 'luxon';
import { prisma } from '../../db/client';

export async function createTextEntry(
  coupleId: string,
  authorId: string,
  content: string,
): Promise<DiaryEntry> {
  return prisma.diaryEntry.create({
    data: { coupleId, authorId, content, mediaType: MediaType.TEXT },
  });
}

export async function createMediaEntry(
  coupleId: string,
  authorId: string,
  mediaType: MediaType,
  mediaUrl: string,
  caption: string | null,
): Promise<DiaryEntry> {
  return prisma.diaryEntry.create({
    data: { coupleId, authorId, mediaType, mediaUrl, content: caption },
  });
}

function dayBounds(zone: string, at: DateTime = DateTime.now()): { start: Date; end: Date } {
  const local = at.setZone(zone);
  return { start: local.startOf('day').toJSDate(), end: local.endOf('day').toJSDate() };
}

export async function getTodayEntries(coupleId: string, zone: string): Promise<DiaryEntry[]> {
  const { start, end } = dayBounds(zone);
  return prisma.diaryEntry.findMany({
    where: { coupleId, createdAt: { gte: start, lte: end } },
    orderBy: { createdAt: 'asc' },
  });
}

export async function hasEntryToday(coupleId: string, zone: string): Promise<boolean> {
  const { start, end } = dayBounds(zone);
  const count = await prisma.diaryEntry.count({
    where: { coupleId, createdAt: { gte: start, lte: end } },
  });
  return count > 0;
}

export async function countEntries(coupleId: string): Promise<number> {
  return prisma.diaryEntry.count({ where: { coupleId } });
}

/**
 * "On this day": prefer an old entry sharing today's month/day, otherwise a
 * random entry older than two weeks. Returns null when there's nothing old yet.
 */
export async function getMemoryEntry(coupleId: string): Promise<DiaryEntry | null> {
  const cutoff = DateTime.now().minus({ days: 14 }).toJSDate();
  const old = await prisma.diaryEntry.findMany({
    where: { coupleId, createdAt: { lt: cutoff } },
    orderBy: { createdAt: 'desc' },
    take: 300,
  });
  if (old.length === 0) return null;

  const today = DateTime.now();
  const sameDay = old.filter((e) => {
    const d = DateTime.fromJSDate(e.createdAt);
    return d.month === today.month && d.day === today.day;
  });
  const pool = sameDay.length > 0 ? sameDay : old;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}
