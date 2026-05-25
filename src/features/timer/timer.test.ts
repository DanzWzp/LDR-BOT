import { describe, it, expect } from 'vitest';
import { pomodoroSegments, timerActivityKey } from './timer.service';
import { TimerType } from '@prisma/client';

describe('pomodoroSegments', () => {
  it('starts with a work segment and alternates', () => {
    const segs = pomodoroSegments(60);
    expect(segs[0]).toEqual({ atMin: 0, kind: 'work' });
    expect(segs.map((s) => s.kind)).toEqual(['work', 'break', 'work', 'break']);
    expect(segs.map((s) => s.atMin)).toEqual([0, 25, 30, 55]);
  });

  it('never schedules a segment beyond the total duration', () => {
    for (const segs of [pomodoroSegments(25), pomodoroSegments(50), pomodoroSegments(100)]) {
      for (const s of segs) expect(s.atMin).toBeLessThan(100);
    }
    expect(pomodoroSegments(25)).toHaveLength(1);
  });
});

describe('timerActivityKey', () => {
  it('maps each timer type to an i18n key', () => {
    for (const type of Object.values(TimerType)) {
      expect(timerActivityKey(type)).toMatch(/^timer\.type_/);
    }
  });
});
