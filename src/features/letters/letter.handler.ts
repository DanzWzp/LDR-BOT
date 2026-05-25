import { Composer, InlineKeyboard } from 'grammy';
import { DateTime } from 'luxon';
import type { MyContext } from '../../context';
import {
  createLetter,
  deliveryLabel,
  getPending,
  getReceived,
} from './letter.service';
import { letterMenu } from '../../utils/keyboards';
import { esc, formatDate } from '../../utils/format';

export const letterComposer = new Composer<MyContext>();

async function showMenu(ctx: MyContext): Promise<void> {
  await ctx.reply(ctx.t('letter.menu'), { reply_markup: letterMenu(ctx.t) });
}

function whenKeyboard(ctx: MyContext): InlineKeyboard {
  return new InlineKeyboard()
    .text(ctx.t('letter.preset_tomorrow'), 'letter:when:1d')
    .text(ctx.t('letter.preset_week'), 'letter:when:7d')
    .row()
    .text(ctx.t('letter.preset_month'), 'letter:when:1mo')
    .text(ctx.t('letter.preset_anniv'), 'letter:when:anniv')
    .row()
    .text(ctx.t('letter.preset_custom'), 'letter:when:custom');
}

function presetDate(ctx: MyContext, kind: string): Date {
  const zone = ctx.user?.timezone ?? 'UTC';
  const now = DateTime.now().setZone(zone);
  switch (kind) {
    case '1d':
      return now.plus({ days: 1 }).toJSDate();
    case '7d':
      return now.plus({ weeks: 1 }).toJSDate();
    case '1mo':
      return now.plus({ months: 1 }).toJSDate();
    case 'anniv': {
      const ann = ctx.couple?.anniversaryDate;
      if (!ann) return now.plus({ years: 1 }).toJSDate();
      const a = DateTime.fromJSDate(ann).setZone(zone);
      let next = now.set({ month: a.month, day: a.day }).startOf('day').plus({ hours: 9 });
      if (next <= now) next = next.plus({ years: 1 });
      return next.toJSDate();
    }
    default:
      return now.plus({ days: 1 }).toJSDate();
  }
}

letterComposer.command('letter', async (ctx) => {
  const arg = ctx.match?.trim();
  if (arg === 'new') return startNew(ctx);
  if (arg === 'pending') return showPending(ctx);
  if (arg === 'received') return showReceived(ctx);
  return showMenu(ctx);
});

letterComposer.callbackQuery('letter:new', async (ctx) => {
  await ctx.answerCallbackQuery();
  await startNew(ctx);
});
letterComposer.callbackQuery('letter:pending', async (ctx) => {
  await ctx.answerCallbackQuery();
  await showPending(ctx);
});
letterComposer.callbackQuery('letter:received', async (ctx) => {
  await ctx.answerCallbackQuery();
  await showReceived(ctx);
});

async function startNew(ctx: MyContext): Promise<void> {
  ctx.session.step = 'letter:content';
  ctx.session.draft = {};
  await ctx.reply(ctx.t('letter.content_prompt'));
}

/** Step handler: user wrote the letter body. */
export async function handleLetterContent(ctx: MyContext): Promise<void> {
  const text = ctx.message?.text?.trim();
  if (!text) return;
  ctx.session.draft.content = text;
  ctx.session.step = undefined;
  await ctx.reply(ctx.t('letter.choose_when'), { reply_markup: whenKeyboard(ctx) });
}

letterComposer.callbackQuery(/^letter:when:(1d|7d|1mo|anniv)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const kind = ctx.match[1]!;
  await schedule(ctx, presetDate(ctx, kind));
});

letterComposer.callbackQuery('letter:when:custom', async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.step = 'letter:date';
  await ctx.reply(ctx.t('letter.ask_date'));
});

/** Step handler: user typed a custom delivery date. */
export async function handleLetterDate(ctx: MyContext): Promise<void> {
  const text = ctx.message?.text?.trim();
  if (!text) return;
  const zone = ctx.user?.timezone ?? 'UTC';
  const dt = DateTime.fromFormat(text, 'yyyy-LL-dd', { zone }).set({ hour: 9 });
  if (!dt.isValid) {
    await ctx.reply(ctx.t('letter.invalid_date'));
    return;
  }
  if (dt.toMillis() <= Date.now()) {
    await ctx.reply(ctx.t('letter.date_past'));
    return;
  }
  await schedule(ctx, dt.toJSDate());
}

async function schedule(ctx: MyContext, deliverAt: Date): Promise<void> {
  const { couple, user, partner } = ctx;
  const content = ctx.session.draft.content;
  if (!couple || !user || !partner || typeof content !== 'string') {
    await ctx.reply(ctx.t('common.error'));
    return;
  }
  await createLetter(couple.id, user.id, partner.id, content, deliverAt);
  ctx.session.draft = {};
  ctx.session.step = undefined;
  await ctx.reply(
    ctx.t('letter.scheduled', { date: formatDate(deliverAt, ctx.user?.timezone ?? undefined) }),
  );
}

async function showPending(ctx: MyContext): Promise<void> {
  if (!ctx.user) return;
  const letters = await getPending(ctx.user.id);
  if (letters.length === 0) {
    await ctx.reply(ctx.t('letter.pending_empty'));
    return;
  }
  const recipient = esc(ctx.partner?.name ?? '');
  const lines = [ctx.t('letter.pending_title')];
  for (const l of letters) {
    lines.push(ctx.t('letter.pending_line', { recipient, date: deliveryLabel(l.deliverAt) }));
  }
  await ctx.reply(lines.join('\n'));
}

async function showReceived(ctx: MyContext): Promise<void> {
  if (!ctx.user) return;
  const letters = await getReceived(ctx.user.id);
  if (letters.length === 0) {
    await ctx.reply(ctx.t('letter.received_empty'));
    return;
  }
  const author = esc(ctx.partner?.name ?? '');
  const lines = [ctx.t('letter.received_title')];
  for (const l of letters) {
    lines.push(
      ctx.t('letter.received_line', {
        author,
        date: deliveryLabel(l.deliverAt),
        content: esc(l.content),
      }),
    );
  }
  await ctx.reply(lines.join('\n\n'));
}
