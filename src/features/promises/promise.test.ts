import { describe, it, expect } from 'vitest';
import { shortId } from './promise.service';
import { progressBar } from '../../utils/format';

describe('promise helpers', () => {
  it('shortId takes the first 6 characters', () => {
    expect(shortId('ckxyz1234567890')).toBe('ckxyz1');
  });

  it('progressBar renders 10 segments and clamps', () => {
    const filled = (n: number) => 'â'.repeat(n) + 'â'.repeat(10 - n);
    expect(progressBar(0)).toBe(filled(0));
    expect(progressBar(100)).toBe(filled(10));
    expect(progressBar(50)).toBe(filled(5));
    expect(progressBar(150)).toBe(filled(10)); // clamped high
    expect(progressBar(-20)).toBe(filled(0)); // clamped low
    expect([...progressBar(37)]).toHaveLength(10);
  });
});
