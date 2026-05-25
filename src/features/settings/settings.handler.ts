import { Composer } from 'grammy';
import type { MyContext } from '../../context';
import { prisma } from '../../db/client';
import { settingsMenu, deleteConfirm } from '../../utils/keyboards';
import { translate } from '../../middleware/i18n';
import { notifyUser } from '../../services/notify';
import type { Language } from '../../config/constants';

export const settingsComposer = new Composer<MyContext>();

settingsComposer.command('settings', async (ctx) => {
  await ctx.reply(ctx.t('settings.menu'), { reply_markup: settingsMenu(ctx.t) });
});

settingsComposer.command('deletemydata', async (ctx) => {
  await ctx.reply(ctx.t('settings.delete_confirm'), { reply_markup: deleteConfirm(ctx.t) });
});

settingsComposer.callbackQuery('settings:lang', async (ctx) => {
  await ctx.answerCallbackQuery();
  if (!ctx.user) return;
  const next: Language = ctx.user.language === 'id' ? 'en' : 'id';
  await prisma.user.update({ where: { id: ctx.user.id }, data: { language: next } });
  ctx.session.language = next;
  ctx.lang = next;
  ctx.t = (key, params) => translate(next, key, params);
  await ctx.reply(ctx.t('settings.lang_changed'), { reply_markup: settingsMenu(ctx.t) });
});

settingsComposer.callbackQuery('settings:delete', async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply(ctx.t('settings.delete_confirm'), { reply_markup: deleteConfirm(ctx.t) });
});

settingsComposer.callbackQuery('settings:cancel', async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.step = undefined;
  ctx.session.draft = {};
  await ctx.editMessageText(ctx.t('common.cancelled')).catch(() => undefined);
});

settingsComposer.callbackQuery('settings:delete:yes', async (ctx) => {
  await ctx.answerCallbackQuery();
  const couple = ctx.couple;
  if (!couple) {
    await ctx.reply(ctx.t('common.paired_required'));
    return;
  }
  const userIds = [couple.user1Id, couple.user2Id];

  // Tell the partner before their record disappears.
  if (ctx.partner) {
    const lang = (ctx.partner.language as Language | undefined) ?? 'id';
    await notifyUser(ctx.partner.id, translate(lang, 'settings.deleted'));
  }

  await prisma.$transaction([
    prisma.currentStatus.deleteMany({ where: { userId: { in: userIds } } }),
    prisma.pairingCode.deleteMany({ where: { userId: { in: userIds } } }),
    prisma.couple.delete({ where: { id: couple.id } }),
    prisma.user.deleteMany({ where: { id: { in: userIds } } }),
  ]);

  ctx.session.step = undefined;
  ctx.session.draft = {};
  await ctx.reply(ctx.t('settings.deleted'));
});
