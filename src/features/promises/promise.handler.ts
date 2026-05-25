import { Composer } from 'grammy';
import type { MyContext } from '../../context';
import { addPromise, findByShortId, listActive, setProgress, shortId } from './promise.service';
import { promiseMenu } from '../../utils/keyboards';
import { esc, formatDate, parseISODate, progressBar } from '../../utils/format';
import { translate } from '../../middleware/i18n';
import { notifyUser } from '../../services/notify';
import type { Language } from '../../config/constants';
import type { CouplePromise } from '@prisma/client';

export const promiseComposer = new Composer<MyContext>();

async function showMenu(ctx: MyContext): Promise<void> {
  await ctx.reply(ctx.t('promise.menu'), { reply_markup: promiseMenu(ctx.t) });
}

function renderPromiseLine(ctx: MyContext, p: CouplePromise): string {
  const target = p.targetDate
    ? ctx.t('promise.target_suffix', { date: formatDate(p.targetDate, ctx.user?.timezone ?? undefined) })
    : '';
  return ctx.t('promise.list_line', {
    id: shortId(p.id),
    title: esc(p.title),
    bar: progressBar(p.progress),
    progress: p.progress,
    target,
  });
}

async function showList(ctx: MyContext): Promise<void> {
  if (!ctx.couple) return;
  const promises = await listActive(ctx.couple.id);
  if (promises.length === 0) {
    await ctx.reply(ctx.t('promise.list_empty'), { reply_markup: promiseMenu(ctx.t) });
    return;
  }
  const lines = [ctx.t('promise.list_title'), ...promises.map((p) => renderPromiseLine(ctx, p))];
  await ctx.reply(lines.join('\n\n'));
}

promiseComposer.command('promise', async (ctx) => {
  const parts = (ctx.match ?? '').trim().split(/\s+/).filter(Boolean);
  const sub = parts[0];
  if (sub === 'add') return startAdd(ctx);
  if (sub === 'list') return showList(ctx);
  if (sub === 'update') return handleUpdateCommand(ctx, parts.slice(1));
  return showMenu(ctx);
});

promiseComposer.callbackQuery('promise:add', async (ctx) => {
  await ctx.answerCallbackQuery();
  await startAdd(ctx);
});
promiseComposer.callbackQuery('promise:list', async (ctx) => {
  await ctx.answerCallbackQuery();
  await showList(ctx);
});

async function startAdd(ctx: MyContext): Promise<void> {
  ctx.session.step = 'promise:title';
  ctx.session.draft = {};
  await ctx.reply(ctx.t('promise.title_prompt'));
}

export async function handlePromiseTitle(ctx: MyContext): Promise<void> {
  const title = ctx.message?.text?.trim();
  if (!title) return;
  ctx.session.draft.title = title;
  ctx.session.step = 'promise:description';
  await ctx.reply(ctx.t('promise.desc_prompt'));
}

export async function handlePromiseDescription(ctx: MyContext): Promise<void> {
  const text = ctx.message?.text?.trim();
  if (!text) return;
  if (text !== '/skip') ctx.session.draft.description = text;
  ctx.session.step = 'promise:target';
  await ctx.reply(ctx.t('promise.target_prompt'));
}

export async function handlePromiseTarget(ctx: MyContext): Promise<void> {
  const text = ctx.message?.text?.trim();
  const couple = ctx.couple;
  const userId = ctx.user?.id;
  if (!text || !couple || !userId) return;

  let targetDate: Date | null = null;
  if (text !== '/skip') {
    const parsed = parseISODate(text);
    if (!parsed) {
      await ctx.reply(ctx.t('onboarding.invalid_date'));
      return;
    }
    targetDate = parsed;
  }

  const title = ctx.session.draft.title;
  const description = ctx.session.draft.description;
  if (typeof title !== 'string') {
    await ctx.reply(ctx.t('common.error'));
    return;
  }
  await addPromise(
    couple.id,
    userId,
    title,
    typeof description === 'string' ? description : null,
    targetDate,
  );
  ctx.session.step = undefined;
  ctx.session.draft = {};
  await ctx.reply(ctx.t('promise.added', { title: esc(title) }));
}

async function handleUpdateCommand(ctx: MyContext, args: string[]): Promise<void> {
  const couple = ctx.couple;
  if (!couple) return;
  const [code, valueRaw] = args;
  const value = Number(valueRaw);
  if (!code || valueRaw === undefined || Number.isNaN(value)) {
    await ctx.reply(ctx.t('promise.update_usage'));
    return;
  }
  const promise = await findByShortId(couple.id, code);
  if (!promise) {
    await ctx.reply(ctx.t('promise.update_notfound'));
    return;
  }
  const { promise: updated, justCompleted } = await setProgress(promise, value);
  await ctx.reply(
    ctx.t('promise.updated', {
      title: esc(updated.title),
      progress: updated.progress,
      bar: progressBar(updated.progress),
    }),
  );

  if (justCompleted) {
    await celebrate(ctx, updated.title);
  }
}

async function celebrate(ctx: MyContext, title: string): Promise<void> {
  await ctx.reply(ctx.t('promise.completed', { title: esc(title) }));
  if (ctx.partner) {
    const lang = (ctx.partner.language as Language | undefined) ?? 'id';
    await notifyUser(ctx.partner.id, translate(lang, 'promise.completed', { title: esc(title) }));
  }
}
