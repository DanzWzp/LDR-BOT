import { describe, it, expect } from 'vitest';
import {
  daysSince,
  daysUntil,
  esc,
  isValidTimezone,
  mdToHtml,
  parseISODate,
} from './format';

describe('esc', () => {
  it('escapes HTML-significant characters', () => {
    expect(esc('a < b & c > d')).toBe('a &lt; b &amp; c &gt; d');
    expect(esc(null)).toBe('');
    expect(esc(42)).toBe('42');
  });
});

describe('mdToHtml', () => {
  it('converts lightweight markdown to HTML', () => {
    expect(mdToHtml('*bold*')).toBe('<b>bold</b>');
    expect(mdToHtml('`code`')).toBe('<code>code</code>');
    expect(mdToHtml('_italic_')).toBe('<i>italic</i>');
  });

  it('escapes raw angle brackets in templates', () => {
    expect(mdToHtml('1 < 2')).toBe('1 &lt; 2');
  });
});

describe('date helpers', () => {
  it('parseISODate accepts valid dates and rejects malformed input', () => {
    expect(parseISODate('2024-02-14')).toBeInstanceOf(Date);
    expect(parseISODate('2024-13-40')).toBeNull();
    expect(parseISODate('14/02/2024')).toBeNull();
    expect(parseISODate('not a date')).toBeNull();
  });

  it('isValidTimezone validates IANA names', () => {
    expect(isValidTimezone('Asia/Jakarta')).toBe(true);
    expect(isValidTimezone('Europe/London')).toBe(true);
    expect(isValidTimezone('Mars/Phobos')).toBe(false);
  });

  it('daysSince and daysUntil count whole days', () => {
    const a = new Date('2024-01-01T00:00:00Z');
    const b = new Date('2024-01-11T00:00:00Z');
    expect(daysSince(a, b)).toBe(10);
    expect(daysUntil(b, a)).toBe(10);
    expect(daysSince(b, a)).toBe(0); // never negative
  });
});
