import { type Timer, TimerType } from '@prisma/client';
import { prisma } from '../../db/client';
import { POMODORO_BREAK_MIN, POMODORO_WORK_MIN } from '../../config/constants';
import type { Language } from '../../config/constants';
import { translate } from '../../middleware/i18n';
import { notifyUser } from '../../services/notify';
import { partnerIdOf } from '../../middleware/auth';

export function timerActivityKey(type: TimerType): string {
  switch (type) {
    case TimerType.SLEEP:
      return 'timer.type_sleep';
    case TimerType.WORKOUT:
      return 'timer.type_workout';
    case TimerType.STUDY:
      return 'timer.type_study';
    case TimerType.MEAL:
      return 'timer.type_meal';
  }
}

export async function createTimer(
  coupleId: string,
  type: TimerType,
  durationMin: number,
  initiatorId: string,
): Promise<Timer> {
  return prisma.timer.create({
    data: { coupleId, type, durationMin, initiatorId, startsAt: new Date() },
  });
}

export async function joinTimer(timerId: string): Promise<Timer | null> {
  const timer = await prisma.timer.findUnique({ where: { id: timerId } });
  if (!timer) return null;
  return prisma.timer.update({ where: { id: timerId }, data: { partnerJoined: true } });
}

export async function getTimer(timerId: string): Promise<Timer | null> {
  return prisma.timer.findUnique({ where: { id: timerId } });
}

/** Pure: Pomodoro work/break segment schedule across a total duration. */
export function pomodoroSegments(durationMin: number): { atMin: number; kind: 'work' | 'break' }[] {
  const segments: { atMin: number; kind: 'work' | 'break' }[] = [];
  let elapsed = 0;
  let working = true;
  while (elapsed < durationMin) {
    segments.push({ atMin: elapsed, kind: working ? 'work' : 'break' });
    elapsed += working ? POMODORO_WORK_MIN : POMODORO_BREAK_MIN;
    working = !working;
  }
  return segments;
}

/** Send a localized timer message to the initiator and (if joined) the partner. */
async function fire(
  timerId: string,
  msgKey: string,
  activityKey: string,
  minutes: number,
): Promise<void> {
  const timer = await prisma.timer.findUnique({ where: { id: timerId } });
  if (!timer) return;
  const couple = await prisma.couple.findUnique({ where: { id: timer.coupleId } });
  if (!couple) return;

  const targets = [timer.initiatorId];
  if (timer.partnerJoined) targets.push(partnerIdOf(couple, timer.initiatorId));

  for (const userId of targets) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const lang = (user?.language as Language | undefined) ?? 'id';
    const activity = translate(lang, activityKey);
    await notifyUser(userId, translate(lang, msgKey, { activity, minutes }));
  }
}

/**
 * Schedule in-process notifications for a timer: Pomodoro cycles for STUDY,
 * plus a completion message at the end. Note: timers live in memory and are
 * lost on restart (acceptable for short synced sessions).
 */
export function scheduleTimerNotifications(timer: Timer): void {
  const activityKey = timerActivityKey(timer.type);

  if (timer.type === TimerType.STUDY) {
    for (const seg of pomodoroSegments(timer.durationMin)) {
      const minutes = seg.kind === 'work' ? POMODORO_WORK_MIN : POMODORO_BREAK_MIN;
      const key = seg.kind === 'work' ? 'timer.pomodoro_work' : 'timer.pomodoro_break';
      setTimeout(
        () => void fire(timer.id, key, activityKey, minutes),
        seg.atMin * 60_000,
      );
    }
  }

  setTimeout(
    () => void fire(timer.id, 'timer.done', activityKey, timer.durationMin),
    timer.durationMin * 60_000,
  );
}
