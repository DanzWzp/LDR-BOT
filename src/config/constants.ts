export const PAIRING_CODE_LENGTH = 6;
export const PAIRING_CODE_TTL_MIN = 15;

// Excludes ambiguous characters (0/O, 1/I) for easy manual entry.
export const PAIRING_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const WEATHER_CACHE_MIN = 30;

// Milestone day thresholds that trigger an auto celebration.
export const MILESTONE_DAYS = [100, 365, 500, 1000] as const;

// One deep question per 24h to preserve intentionality.
export const QUESTION_COOLDOWN_HOURS = 24;

export const MOOD_HISTORY_DAYS = 30;

export const DIARY_REMINDER_HOUR = 21; // 21:00 local time
export const PROMISE_REMINDER_HOUR = 19; // Sunday 19:00 local time
export const PROMISE_REMINDER_WEEKDAY = 7; // luxon: Sunday = 7

export const POMODORO_WORK_MIN = 25;
export const POMODORO_BREAK_MIN = 5;

export const MOOD_EMOJIS: Record<number, string> = {
  1: 'ð­',
  2: 'ð',
  3: 'ð',
  4: 'ð',
  5: 'ð',
};

export const SUPPORTED_LANGUAGES = ['id', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
