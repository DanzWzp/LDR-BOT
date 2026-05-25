import { Composer } from 'grammy';
import type { MyContext } from '../../context';
import { daysTogether, getStats, runMilestoneCheck, setMeetup } from './missyou.service';
import { missMenu } from '../../utils/keyboards';
import { daysUntil, formatDate, parseISODate } from '../../utils/format';
import { MOOD_EMOJIS } from '../../config/constants';

export const missyouComposer = new Composer<MyContext>();

async function renderMiss(ctx: MyContext): Promise<void> {
  const couple = ctx.couple;
  if (!couple) return;

  // Opportunistically celebrate any milestone reached since last view.
  await runMilestoneCheck(couple.id);

  const lines = [ctx.t('miss.title'), ctx.t('miss.days_ldr', { days: daysTogether(couple) })];

  if (couple.nextMeetupDate) {
    const left = daysUntil(couple.nextMeetupDate);
    lines.push(
      left <= 0
        ? ctx.t('miss.countdown_today')
        : ctx.t('miss.countdown', {
            days: left,
            date: formatDate(couple.nextMeetupDate, ctx.user?.timezone ?? undefined),
          }),
    );
  } else {
    lines.push(ctx.t('miss.no_meetup'));
  }

  const stats = await getStats(couple.id);
  lines.push(
    '',
    ctx.t('miss.stats_title'),
    ctx.t('miss.stat_diary', { count: stats.diary }),
    ctx.t('miss.stat_questions', { count: stats.questions }),
    ctx.t('miss.stat_moods', { emoji: MOOD_EMOJIS[5] ?? 'ð', count: stats.moods }),
  );

  await ctx.reply(lines.join('\n'), { reply_markup: missMenu(ctx.t) });
}

missyouComposer.command('miss', async (ctx) => {
  if (ctx.match?.trim() === 'setmeetup') return startSetMeetup(ctx);
  return renderMiss(ctx);
});

missyouComposer.callbackQuery('miss:setmeetup', async (ctx) => {
  await ctx.answerCallbackQuery();
  await startSetMeetup(ctx);
});

async function startSetMeetup(ctx: MyContext): Promise<void> {
  ctx.session.step = 'miss:meetup';
  await ctx.reply(ctx.t('miss.set_meetup_prompt'));
}

/** Step handler: user sent their next meetup date. */
export async function handleSetMeetup(ctx: MyContext): Promise<void> {
  const text = ctx.message?.text?.trim();
  const couple = ctx.couple;
  if (!text || !couple) return;
  const date = parseISODate(text);
  if (!date) {
    await ctx.reply(ctx.t('miss.invalid_date'));
    return;
  }
  await setMeetup(couple.id, date);
  ctx.session.step = undefined;
  await ctx.reply(
    ctx.t('miss.meetup_saved', { date: formatDate(date, ctx.user?.timezone ?? undefined) }),
  );
}
