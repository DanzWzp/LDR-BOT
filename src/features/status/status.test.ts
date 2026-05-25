import { describe, it, expect } from 'vitest';
import { MOOD_EMOJIS } from '../../config/constants';
import { localTime } from '../../utils/format';

describe('status rendering helpers', () => {
  it('has an emoji for each mood scale 1..5', () => {
    for (let scale = 1; scale <= 5; scale++) {
      expect(MOOD_EMOJIS[scale]).toBeTruthy();
    }
  });

  it('formats local time as HH:mm in a given timezone', () => {
    const at = new Date('2024-01-01T00:00:00Z');
    expect(localTime('Asia/Jakarta', at)).toBe('07:00'); // UTC+7
    expect(localTime('UTC', at)).toBe('00:00');
  });
});
