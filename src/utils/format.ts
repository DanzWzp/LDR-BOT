import { DateTime } from 'luxon';

/** Escape user-provided content for Telegram HTML parse mode. */
export function esc(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  return String(input).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Convert the lightweight Markdown used in our i18n templates into safe HTML.
 * Templates are author-controlled; dynamic values must be escaped with esc()
 * by the caller before interpolation.
 */
export function mdToHtml(template: string): string {
  let s = esc(template);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*([^*\n]+)\*/g, '<b>$1</b>');
  s = s.replace(/_([^_\n]+)_/g, '<i>$1</i>');
  return s;
}

/** A 10-segment text progress bar, e.g. ââââââ for 60%. */
export function progressBar(progress: number, segments = 10): string {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const filled = Math.round((clamped / 100) * segments);
  return 'â'.repeat(filled) + 'â'.repeat(segments - filled);
}

/** Whole days elapsed since a date (>= 0). */
export function daysSince(from: Date, now: Date = new Date()): number {
  const start = DateTime.fromJSDate(from).startOf('day');
  const end = DateTime.fromJSDate(now).startOf('day');
  return Math.max(0, Math.floor(end.diff(start, 'days').days));
}

/** Whole days from now until a future date (can be negative if past). */
export function daysUntil(target: Date, now: Date = new Date()): number {
  const start = DateTime.fromJSDate(now).startOf('day');
  const end = DateTime.fromJSDate(target).startOf('day');
  return Math.round(end.diff(start, 'days').days);
}

/** Format a date as YYYY-MM-DD in an optional timezone. */
export function formatDate(date: Date, zone?: string): string {
  const dt = DateTime.fromJSDate(date);
  return (zone ? dt.setZone(zone) : dt).toFormat('yyyy-LL-dd');
}

/** Local clock time HH:mm in a timezone. */
export function localTime(zone: string, at: Date = new Date()): string {
  return DateTime.fromJSDate(at).setZone(zone).toFormat('HH:mm');
}

/** Human "x menit/jam/hari lalu" style relative label (Indonesian). */
export function relativeFromNow(date: Date, now: Date = new Date()): string {
  const diffMin = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (diffMin < 1) return 'baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} hari lalu`;
}

/** Validate an IANA timezone string. */
export function isValidTimezone(tz: string): boolean {
  return DateTime.local().setZone(tz).isValid;
}

/** Parse a strict YYYY-MM-DD date, returning a Date at local midnight or null. */
export function parseISODate(input: string): Date | null {
  const trimmed = input.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const dt = DateTime.fromFormat(trimmed, 'yyyy-LL-dd');
  return dt.isValid ? dt.toJSDate() : null;
}
