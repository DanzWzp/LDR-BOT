import { describe, it, expect } from 'vitest';
import { formatDate } from '../../utils/format';

describe('diary date formatting', () => {
  it('formats the memory date as yyyy-LL-dd', () => {
    const d = new Date('2023-02-14T10:30:00Z');
    expect(formatDate(d, 'UTC')).toBe('2023-02-14');
  });

  it('respects the timezone when crossing midnight', () => {
    const d = new Date('2023-02-14T20:00:00Z'); // 2023-02-15 03:00 in Jakarta
    expect(formatDate(d, 'Asia/Jakarta')).toBe('2023-02-15');
  });
});
