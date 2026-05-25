import cron, { type ScheduledTask } from 'node-cron';
import { DateTime } from 'luxon';
import { prisma } from '../db/client';
import { logger } from '../utils/logger';
import { translate } from '../middleware/i18n';
import { notifyUser } from './notify';
import { esc, progressBar } from '../utils/format';
import {
  DIARY_REMINDER_HOUR,
  PROMISE_REMINDER_HOUR,
  PROMISE_REMINDER_WEEKDAY,
} from '../config/constants';
import type { Language } from '../config/constants';
import { deliverDueLetters } from '../features/letters/letter.service';
import { hasEntryToday } from '../features/diary/diary.service';
import { runMilestoneCheck } from '../features/missyou/missyou.service';
import { listActive } from '../features/promises/promise.service';

const tasks: ScheduledTask[] = [];

async function safe(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (err) {
    logger.error({ err, job: name }, 'scheduled job failed');
  }
}

/** Every 5 minutes: deliver any letters whose time has come. */
async function deliverLettersJob(): Promise<void> {
  const count = await deliverDueLetters();
  if (count > 0) logger.info({ count }, 'letters delivered');
}

/** Once a day: detect & celebrate milestones for every couple. */
async function milestoneJob(): Promise<void> {
  const couples = await prisma.couple.findMany();
  for (const couple of couples) {
    await runMilestoneCheck(couple.id);
  }
}

/**
 * Hourly, timezone-aware tick:
 *  - 21:00 local: nudge a user who hasn't written a diary entry today.
 *  - Sunday 19:00 local: remind a user of in-progress promises.
 */
async function hourlyTick(): Promise<void> {
  const couples = await prisma.couple.findMany();
  for (const couple of couples) {
    const users = await prisma.user.findMany({
      where: { id: { in: [couple.user1Id, couple.user2Id] } },
    });

    for (const user of users) {
      if (!user.timezone) continue;
      const lang = (user.language as Language | undefined) ?? 'id';
      const now = DateTime.now().setZone(user.timezone);
      const partner = users.find((u) => u.id !== user.id);

      if (now.hour === DIARY_REMINDER_HOUR) {
        const written = await hasEntryToday(couple.id, user.timezone);
        if (!written) {
          await notifyUser(
            user.id,
            translate(lang, 'diary.reminder', { partner: esc(partner?.name ?? '') }),
          );
        }
      }

      if (now.weekday === PROMISE_REMINDER_WEEKDAY && now.hour === PROMISE_REMINDER_HOUR) {
        const active = await listActive(couple.id);
        if (active.length > 0) {
          const list = active
            .map((p) => `â¢ ${esc(p.title)} ${progressBar(p.progress)} ${p.progress}%`)
            .join('\n');
          await notifyUser(user.id, translate(lang, 'promise.reminder', { list }));
        }
      }
    }
  }
}

/** Register all cron jobs. Returns a stop function for graceful shutdown. */
export function registerScheduler(): () => void {
  tasks.push(cron.schedule('*/5 * * * *', () => void safe('letters', deliverLettersJob)));
  tasks.push(cron.schedule('0 * * * *', () => void safe('hourly', hourlyTick)));
  tasks.push(cron.schedule('10 0 * * *', () => void safe('milestones', milestoneJob)));
  logger.info({ jobs: tasks.length }, 'scheduler started');

  return () => {
    for (const task of tasks) task.stop();
  };
}
