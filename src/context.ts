import type { Context, SessionFlavor } from 'grammy';
import type { Couple, User } from '@prisma/client';
import type { Language } from './config/constants';

/** Multi-step conversation states, stored in the session. */
export type Step =
  | 'pairing:enter_code'
  | 'onboarding:name'
  | 'onboarding:timezone'
  | 'onboarding:city'
  | 'onboarding:anniversary'
  | 'status:activity'
  | 'diary:write'
  | 'letter:content'
  | 'letter:date'
  | 'miss:meetup'
  | 'mood:note'
  | 'promise:title'
  | 'promise:description'
  | 'promise:target'
  | 'questions:answer';

export interface SessionData {
  step?: Step;
  /** Scratch space for in-progress multi-step flows. */
  draft: Record<string, string | number | undefined>;
  language: Language;
}

export function createInitialSession(): SessionData {
  return { draft: {}, language: 'id' };
}

export type TranslateParams = Record<string, string | number>;
export type TranslateFn = (key: string, params?: TranslateParams) => string;

/** Custom properties attached to the grammY context by our middleware. */
export interface CoupleFlavor {
  /** Current Telegram user's DB record (populated by loadUser). */
  user?: User;
  /** Couple record, populated by requirePaired when both users are linked. */
  couple?: Couple;
  /** The other member of the couple, populated by requirePaired. */
  partner?: User;
  /** Translator bound to the current user's language (populated by i18n). */
  t: TranslateFn;
  /** Resolved language for the current user. */
  lang: Language;
}

export type MyContext = Context & SessionFlavor<SessionData> & CoupleFlavor;
