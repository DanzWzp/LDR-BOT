import { describe, it, expect } from 'vitest';
import { daysTogether, newMilestoneThresholds } from './missyou.service';
import type { Couple } from '@prisma/client';

function makeCouple(overrides: Partial<Couple>): Couple {
  return {
    id: 'c1',
    user1Id: 'u1',
    user2Id: 'u2',
    anniversaryDate: null,
    nextMeetupDate: null,
    playlistUrl: null,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('daysTogether', () => {
  it('counts from anniversary when present', () => {
    const couple = makeCouple({ anniversaryDate: new Date('2024-01-01T00:00:00Z') });
    expect(daysTogether(couple, new Date('2024-01-11T00:00:00Z'))).toBe(10);
  });

  it('falls back to createdAt when no anniversary', () => {
    const couple = makeCouple({ createdAt: new Date('2024-01-01T00:00:00Z') });
    expect(daysTogether(couple, new Date('2024-02-01T00:00:00Z'))).toBe(31);
  });
});

describe('newMilestoneThresholds', () => {
  it('returns thresholds reached but not yet achieved', () => {
    expect(newMilestoneThresholds(120, [])).toEqual([100]);
    expect(newMilestoneThresholds(400, ['DAYS_100'])).toEqual([365]);
    expect(newMilestoneThresholds(1000, ['DAYS_100', 'DAYS_365', 'DAYS_500'])).toEqual([1000]);
  });

  it('returns nothing when none reached or all achieved', () => {
    expect(newMilestoneThresholds(50, [])).toEqual([]);
    expect(newMilestoneThresholds(120, ['DAYS_100'])).toEqual([]);
  });
});
