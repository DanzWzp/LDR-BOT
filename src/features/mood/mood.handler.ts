import { Composer } from 'grammy';
import type { MyContext } from '../../context';
import {
  getRecentMoods,
  logMood,
  pickComfort,
  renderMoodChart,
  setMoodNote,
} from './mood.service';
import { moodHistoryButton, moodMenu } from '../../utils/keyboards';
import { MOOD_EMOJIS, MOOD_HISTORY_DAYS } from '../../config/constants';
import { translate } from '../../middleware/i18n';
import { esc } from '../../utils/format';
import { notifyUser } from '../../services/notify';
import type { Language } from '../../config/constants';

export const moodComposer = new Composer<MyContext>();

async function showMenu(ctx: MyContext): Promise<void> {
  await ctx.reply(ctx.t('mood.prompt'), { reply_markup: moodMenu() });
}

async function showHistory(ctx: MyContext): Promise<void> {
  const me = ctx.user;
  const partner = ctx.partner;
  if (!me || !partner) return;

  const [mine, theirs] = await Promise.all([
    getRecentMoods(me.id, MOOD_HISTORY_DAYS),
    getRecentMoods(partner.id, MOOD_HISTORY_DAYS),
  ]);

  if (mine.length === 0 && theirs.length === 0) {
    await ctx.reply(ctx.t('mood.history_empty'));
    return;
  }

  const toEmojis = (logs: { scale: number; emoji: string }[]): string[] =>
    logs.map((l) => MOOD_EMOJIS[l.scale] ?? l.emoji);

  const lines = [
    ctx.t('mood.history_title'),
    `${esc(me.name ?? 'Kamu')}: ${renderMoodChart(toEmojis(mine))}`,
    `${esc(partner.name ?? 'Pasangan')}: ${renderMoodChart(toEmojis(theirs))}`,
  ];
  await ctx.reply(lines.join('\n'));
}

moodComposer.command('mood', async (ctx) => {
  if (ctx.match?.trim() === 'history') {
    await showHistory(ctx);
    return;
  }
  await showMenu(ctx);
});

moodComposer.callbackQuery('mood:history', async (ctx) => {
  await ctx.answerCallbackQuery();
  await showHistory(ctx);
});

moodComposer.callbackQuery(/^mood:set:([1-5])$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const me = ctx.user;
  const couple = ctx.couple;
  const partner = ctx.partner;
  if (!me || !couple || !partner) return;

  const scale = Number(ctx.match[1]);
  const emoji = MOOD_EMOJIS[scale] ?? 'ð';
  const mood = await logMood(me.id, couple.id, scale, emoji);

  ctx.session.step = 'mood:note';
  ctx.session.draft = { moodId: mood.id, scale };
  await ctx.reply(ctx.t('mood.saved', { emoji }) + '\n' + ctx.t('mood.note_prompt'), {
    reply_markup: moodHistoryButton(ctx.t),
  });

  // If feeling low (1-2), gently nudge the partner right away.
  if (scale <= 2) {
    const lang = (partner.language as Language | undefined) ?? 'id';
    const text = translate(lang, 'mood.partner_down', {
      emoji,
      name: esc(me.name ?? ''),
      note: '',
      suggestion: pickComfort(),
    });
    await notifyUser(partner.id, text);
    await ctx.reply(ctx.t('mood.partner_notified'));
  }
});

/** Step handler: optional note after logging a mood. */
export async function handleMoodNote(ctx: MyContext): Promise<void> {
  const text = ctx.message?.text?.trim();
  const moodId = ctx.session.draft.moodId;
  const scale = Number(ctx.session.draft.scale ?? 3);
  ctx.session.step = undefined;
  ctx.session.draft = {};

  if (!text || text === '/skip' || typeof moodId !== 'string') {
    return;
  }

  await setMoodNote(moodId, text);

  // Forward the note to the partner if the mood was low.
  if (scale <= 2 && ctx.partner) {
    const lang = (ctx.partner.language as Language | undefined) ?? 'id';
    const noteLabel = translate(lang, 'mood.note_label', { note: esc(text) });
    await notifyUser(ctx.partner.id, `${esc(ctx.user?.name ?? '')}${noteLabel}`);
  }
  await ctx.reply(ctx.t('common.done'));
}
