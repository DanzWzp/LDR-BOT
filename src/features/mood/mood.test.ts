import { describe, it, expect } from 'vitest';
import { pickComfort, renderMoodChart } from './mood.service';

describe('mood helpers', () => {
  it('renderMoodChart joins recent entries, capped at max', () => {
    const entries = Array.from({ length: 40 }, () => 'A');
    expect(renderMoodChart(entries, 30)).toHaveLength(30);
    expect(renderMoodChart(['A', 'B', 'C'], 30)).toBe('ABC');
    expect(renderMoodChart([], 30)).toBe('â');
  });

  it('pickComfort always returns a non-empty string', () => {
    for (let i = 0; i < 50; i++) {
      expect(pickComfort().length).toBeGreaterThan(0);
    }
  });
});
