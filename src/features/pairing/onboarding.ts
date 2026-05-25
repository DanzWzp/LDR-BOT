import { Composer } from 'grammy';
import type { MyContext } from '../../context';
import { prisma } from '../../db/client';
import { isValidTimezone, parseISODate } from '../../utils/format';

export const onboardingComposer = new Composer<MyContext>();

/** Kick off the onboarding wizard (name â timezone â city â anniversary). */
export async function startOnboarding(ctx: MyContext): Promise<void> {
  ctx.session.step = 'onboarding:name';
  ctx.session.draft = {};
  await ctx.reply(ctx.t('onboarding.ask_name'));
}

onboardingComposer.callbackQuery('onboard:start', async (ctx) => {
  await ctx.answerCallbackQuery();
  await startOnboarding(ctx);
});

export async function handleName(ctx: MyContext): Promise<void> {
  const userId = ctx.user?.id;
  const name = ctx.message?.text?.trim();
  if (!userId || !name) return;
  await prisma.user.update({ where: { id: userId }, data: { name } });
  ctx.session.step = 'onboarding:timezone';
  await ctx.reply(ctx.t('onboarding.ask_timezone'));
}

export async function handleTimezone(ctx: MyContext): Promise<void> {
  const userId = ctx.user?.id;
  const tz = ctx.message?.text?.trim();
  if (!userId || !tz) return;
  if (!isValidTimezone(tz)) {
    await ctx.reply(ctx.t('onboarding.invalid_timezone'));
    return;
  }
  await prisma.user.update({ where: { id: userId }, data: { timezone: tz } });
  ctx.session.step = 'onboarding:city';
  await ctx.reply(ctx.t('onboarding.ask_city'));
}

export async function handleCity(ctx: MyContext): Promise<void> {
  const userId = ctx.user?.id;
  const text = ctx.message?.text?.trim();
  if (!userId || !text) return;
  const city = text === '/skip' ? null : text;
  await prisma.user.update({ where: { id: userId }, data: { city } });
  await ctx.reply(ctx.t('onboarding.city_saved'));

  if (ctx.couple && !ctx.couple.anniversaryDate) {
    ctx.session.step = 'onboarding:anniversary';
    await ctx.reply(ctx.t('onboarding.ask_anniversary'));
  } else {
    await finishOnboarding(ctx);
  }
}

export async function handleAnniversary(ctx: MyContext): Promise<void> {
  const text = ctx.message?.text?.trim();
  if (!text) return;
  if (text !== '/skip') {
    const date = parseISODate(text);
    if (!date) {
      await ctx.reply(ctx.t('onboarding.invalid_date'));
      return;
    }
    if (ctx.couple) {
      await prisma.couple.update({
        where: { id: ctx.couple.id },
        data: { anniversaryDate: date },
      });
    }
  }
  await finishOnboarding(ctx);
}

async function finishOnboarding(ctx: MyContext): Promise<void> {
  ctx.session.step = undefined;
  ctx.session.draft = {};
  await ctx.reply(ctx.t('onboarding.complete'));
}
