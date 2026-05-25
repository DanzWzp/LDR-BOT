import { Composer, InlineKeyboard } from 'grammy';
import type { MyContext } from '../../context';
import type { RedeemResult } from './pairing.service';
import { prisma } from '../../db/client';
import { createPairingCode, redeemCode } from './pairing.service';
import { startOnboarding } from './onboarding';
import { pairingMenu } from '../../utils/keyboards';
import { PAIRING_CODE_TTL_MIN } from '../../config/constants';
import { translate } from '../../middleware/i18n';
import { esc } from '../../utils/format';
import { notifyUser } from '../../services/notify';
import type { Language } from '../../config/constants';

export const pairingComposer = new Composer<MyContext>();

function completeProfileKeyboard(ctx: MyContext): InlineKeyboard {
  return new InlineKeyboard().text(ctx.t('onboarding.start_btn'), 'onboard:start');
}

pairingComposer.command('start', async (ctx) => {
  if (ctx.couple && ctx.partner) {
    if (!ctx.user?.timezone) {
      await ctx.reply(ctx.t('pairing.success', { partner: esc(ctx.partner.name ?? '') }), {
        reply_markup: completeProfileKeyboard(ctx),
      });
    } else {
      await ctx.reply(ctx.t('help.text'));
    }
    return;
  }
  await ctx.reply(ctx.t('pairing.welcome'), { reply_markup: pairingMenu(ctx.t) });
});

pairingComposer.callbackQuery('pair:gen', async (ctx) => {
  await ctx.answerCallbackQuery();
  if (ctx.couple) {
    await ctx.reply(ctx.t('pairing.already_paired'));
    return;
  }
  if (!ctx.user) return;
  const code = await createPairingCode(ctx.user.id);
  await ctx.reply(ctx.t('pairing.code_generated', { code, minutes: PAIRING_CODE_TTL_MIN }));
});

pairingComposer.callbackQuery('pair:enter', async (ctx) => {
  await ctx.answerCallbackQuery();
  if (ctx.couple) {
    await ctx.reply(ctx.t('pairing.already_paired'));
    return;
  }
  ctx.session.step = 'pairing:enter_code';
  await ctx.reply(ctx.t('pairing.enter_prompt'));
});

const REASON_KEY: Record<Exclude<RedeemResult, { ok: true }>['reason'], string> = {
  invalid: 'pairing.invalid_code',
  expired: 'pairing.expired_code',
  self: 'pairing.self_code',
  already_paired: 'pairing.already_paired',
  partner_busy: 'pairing.partner_busy',
};

/** Step handler: a user typed a partner's code. */
export async function handleEnterCode(ctx: MyContext): Promise<void> {
  const code = ctx.message?.text?.trim();
  if (!code || !ctx.user) return;

  const result = await redeemCode(code, ctx.user.id);
  if (!result.ok) {
    await ctx.reply(ctx.t(REASON_KEY[result.reason]));
    // Keep the step on recoverable errors so the user can retry typing.
    if (result.reason === 'already_paired' || result.reason === 'partner_busy') {
      ctx.session.step = undefined;
    }
    return;
  }

  ctx.session.step = undefined;
  const owner = await prisma.user.findUnique({ where: { id: result.ownerId } });
  await ctx.reply(ctx.t('pairing.success', { partner: esc(owner?.name ?? '') }));

  // Notify the code owner in their language with a button to complete their profile.
  const ownerLang = (owner?.language as Language | undefined) ?? 'id';
  const ownerText = translate(ownerLang, 'pairing.success', {
    partner: esc(ctx.user.name ?? ''),
  });
  const ownerKb = new InlineKeyboard().text(
    translate(ownerLang, 'onboarding.start_btn'),
    'onboard:start',
  );
  await notifyUser(result.ownerId, ownerText, { reply_markup: ownerKb });

  // Begin onboarding for the user who just redeemed the code.
  await startOnboarding(ctx);
}
