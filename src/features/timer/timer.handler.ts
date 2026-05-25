import { Composer } from 'grammy';
import { TimerType } from '@prisma/client';
import type { MyContext } from '../../context';
import {
  createTimer,
  getTimer,
  joinTimer,
  scheduleTimerNotifications,
  timerActivityKey,
} from './timer.service';
import { timerDurationMenu, timerJoinButton, timerTypeMenu } from '../../utils/keyboards';
import { translate } from '../../middleware/i18n';
import { esc } from '../../utils/format';
import { notifyUser } from '../../services/notify';
import type { Language } from '../../config/constants';

export const timerComposer = new Composer<MyContext>();

const TIMER_TYPES = new Set<string>(Object.values(TimerType));

timerComposer.command('timer', async (ctx) => {
  await ctx.reply(ctx.t('timer.menu'), { reply_markup: timerTypeMenu(ctx.t) });
});

timerComposer.callbackQuery(/^timer:type:(SLEEP|WORKOUT|STUDY|MEAL)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const type = ctx.match[1]!;
  await ctx.reply(ctx.t('timer.choose_duration'), { reply_markup: timerDurationMenu(type) });
});

timerComposer.callbackQuery(
  /^timer:dur:(SLEEP|WORKOUT|STUDY|MEAL):(\d+)$/,
  async (ctx) => {
    await ctx.answerCallbackQuery();
    const { couple, user, partner } = ctx;
    if (!couple || !user || !partner) return;

    const type = ctx.match[1] as TimerType;
    const minutes = Number(ctx.match[2]);
    if (!TIMER_TYPES.has(type) || minutes <= 0) return;

    const timer = await createTimer(couple.id, type, minutes, user.id);
    scheduleTimerNotifications(timer);

    const activity = ctx.t(timerActivityKey(type));
    await ctx.reply(ctx.t('timer.started_solo', { activity, minutes }));
    if (type === TimerType.SLEEP) {
      await ctx.reply(ctx.t('timer.sleep_noise'));
    }

    // Invite the partner to join.
    const lang = (partner.language as Language | undefined) ?? 'id';
    const partnerActivity = translate(lang, timerActivityKey(type));
    await notifyUser(
      partner.id,
      translate(lang, 'timer.invited', {
        name: esc(user.name ?? ''),
        activity: partnerActivity,
        minutes,
      }),
      { reply_markup: timerJoinButton((k) => translate(lang, k), timer.id) },
    );
  },
);

timerComposer.callbackQuery(/^timer:join:([a-z0-9]+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const { user, partner } = ctx;
  const timerId = ctx.match[1]!;
  const existing = await getTimer(timerId);
  if (!existing) {
    await ctx.reply(ctx.t('timer.expired'));
    return;
  }
  const timer = await joinTimer(timerId);
  if (!timer || !user || !partner) return;

  const activity = ctx.t(timerActivityKey(timer.type));
  // The joiner's partner is the initiator.
  await ctx.reply(ctx.t('timer.you_joined', { activity, name: esc(partner.name ?? '') }));

  const initiatorLang = (partner.language as Language | undefined) ?? 'id';
  await notifyUser(
    timer.initiatorId,
    translate(initiatorLang, 'timer.partner_joined', { name: esc(user.name ?? '') }),
  );
});
