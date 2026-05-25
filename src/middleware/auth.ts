import type { MiddlewareFn } from 'grammy';
import type { Couple, User } from '@prisma/client';
import { prisma } from '../db/client';
import type { MyContext } from '../context';

/** Find the couple a user belongs to (as user1 or user2), if any. */
export async function findCoupleForUser(userId: string): Promise<Couple | null> {
  return prisma.couple.findFirst({
    where: { OR: [{ user1Id: userId }, { user2Id: userId }] },
  });
}

/** Resolve the partner's User id within a couple. */
export function partnerIdOf(couple: Couple, userId: string): string {
  return couple.user1Id === userId ? couple.user2Id : couple.user1Id;
}

/** Upsert the Telegram user into the DB and attach to ctx.user. */
export const loadUser: MiddlewareFn<MyContext> = async (ctx, next) => {
  const from = ctx.from;
  if (!from || from.is_bot) {
    await next();
    return;
  }
  const telegramId = String(from.id);
  let user = await prisma.user.findUnique({ where: { telegramId } });
  if (!user) {
    user = await prisma.user.create({
      data: { telegramId, name: from.first_name || null },
    });
  }
  ctx.user = user;
  await next();
};

/** Populate ctx.couple / ctx.partner when paired. Never blocks. */
export const loadCouple: MiddlewareFn<MyContext> = async (ctx, next) => {
  const user = ctx.user;
  if (user) {
    const couple = await findCoupleForUser(user.id);
    if (couple) {
      const partner = await prisma.user.findUnique({
        where: { id: partnerIdOf(couple, user.id) },
      });
      ctx.couple = couple;
      ctx.partner = partner ?? undefined;
    }
  }
  await next();
};

/** Guard: only proceed when the user is fully paired. */
export const requirePaired: MiddlewareFn<MyContext> = async (ctx, next) => {
  if (ctx.couple && ctx.partner) {
    await next();
    return;
  }
  // Only nag on explicit commands or button taps; ignore stray messages.
  if (ctx.callbackQuery) {
    await ctx.answerCallbackQuery();
    await ctx.reply(ctx.t('common.paired_required'));
  } else if (ctx.message?.text?.startsWith('/')) {
    await ctx.reply(ctx.t('common.paired_required'));
  }
};

export type { User, Couple };
