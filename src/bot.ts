import { Bot, session } from 'grammy';
import { env } from './config/env';
import { createInitialSession, type MyContext } from './context';
import { logger } from './utils/logger';

import { loadCouple, loadUser, requirePaired } from './middleware/auth';
import { i18nMiddleware } from './middleware/i18n';
import { stepRouter } from './middleware/steps';

import { pairingComposer } from './features/pairing/pairing.handler';
import { onboardingComposer } from './features/pairing/onboarding';
import { settingsComposer } from './features/settings/settings.handler';
import { statusComposer } from './features/status/status.handler';
import { diaryComposer } from './features/diary/diary.handler';
import { missyouComposer } from './features/missyou/missyou.handler';
import { datenightComposer } from './features/datenight/datenight.handler';
import { letterComposer } from './features/letters/letter.handler';
import { questionsComposer } from './features/questions/questions.handler';
import { moodComposer } from './features/mood/mood.handler';
import { timerComposer } from './features/timer/timer.handler';
import { promiseComposer } from './features/promises/promise.handler';

export const bot = new Bot<MyContext>(env.BOT_TOKEN);

// The `/` command menu shown in Telegram clients.
const BOT_COMMANDS_ID = [
  { command: 'start', description: 'Mulai bot / pairing' },
  { command: 'status', description: 'Lihat status pasangan' },
  { command: 'diary', description: 'Jurnal bersama' },
  { command: 'miss', description: 'Hitung rindu & milestone' },
  { command: 'datenight', description: 'Ide kencan virtual' },
  { command: 'letter', description: 'Surat terjadwal' },
  { command: 'questions', description: 'Game pertanyaan dalam' },
  { command: 'mood', description: 'Berbagi suasana hati' },
  { command: 'timer', description: 'Timer aktivitas sinkron' },
  { command: 'promise', description: 'Janji & goals' },
  { command: 'settings', description: 'Pengaturan & hapus data' },
  { command: 'help', description: 'Bantuan' },
];

const BOT_COMMANDS_EN = [
  { command: 'start', description: 'Start bot / pairing' },
  { command: 'status', description: "Partner's status" },
  { command: 'diary', description: 'Shared journal' },
  { command: 'miss', description: 'Countdown & milestones' },
  { command: 'datenight', description: 'Virtual date ideas' },
  { command: 'letter', description: 'Scheduled letters' },
  { command: 'questions', description: 'Deep questions game' },
  { command: 'mood', description: 'Share your mood' },
  { command: 'timer', description: 'Synced activity timer' },
  { command: 'promise', description: 'Promises & goals' },
  { command: 'settings', description: 'Settings & delete data' },
  { command: 'help', description: 'Help' },
];

/** Register the `/` command menu with Telegram (Indonesian default + English). */
export async function setBotCommands(): Promise<void> {
  await bot.api.setMyCommands(BOT_COMMANDS_ID);
  await bot.api.setMyCommands(BOT_COMMANDS_EN, { language_code: 'en' });
}

// Default all plain-text messages/edits to HTML parse mode. Captions on media
// are intentionally left as plain text (they carry raw user content).
bot.api.config.use((prev, method, payload, signal) => {
  if (
    (method === 'sendMessage' || method === 'editMessageText') &&
    payload &&
    typeof payload === 'object' &&
    !('parse_mode' in payload)
  ) {
    (payload as Record<string, unknown>).parse_mode = 'HTML';
  }
  return prev(method, payload, signal);
});

// ---- middleware pipeline ----
bot.use(session({ initial: createInitialSession }));
bot.use(loadUser);
bot.use(loadCouple);
bot.use(i18nMiddleware());

// In-progress multi-step flows take precedence over everything else.
bot.use(stepRouter);

// Works without a couple:
bot.use(pairingComposer);
bot.use(onboardingComposer);
bot.use(settingsComposer);
bot.command('help', async (ctx) => {
  await ctx.reply(ctx.t('help.text'));
});

// Everything below requires a fully paired couple.
bot.use(requirePaired);
bot.use(statusComposer);
bot.use(diaryComposer);
bot.use(missyouComposer);
bot.use(datenightComposer);
bot.use(letterComposer);
bot.use(questionsComposer);
bot.use(moodComposer);
bot.use(timerComposer);
bot.use(promiseComposer);

// Fallbacks for anything unhandled.
bot.on('message:text', async (ctx) => {
  if (ctx.message.text.startsWith('/')) {
    await ctx.reply(ctx.t('common.not_understood'));
  }
});
bot.on('callback_query', (ctx) => ctx.answerCallbackQuery().catch(() => undefined));

// Global error boundary.
bot.catch((err) => {
  logger.error({ err: err.error, update_id: err.ctx.update.update_id }, 'bot handler error');
  const t = (err.ctx as Partial<MyContext>).t;
  void err.ctx.reply(t ? t('common.error') : 'â ï¸ Terjadi kesalahan.').catch(() => undefined);
});
