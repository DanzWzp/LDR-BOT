import type { InlineKeyboard } from 'grammy';
import { bot } from '../bot';
import { prisma } from '../db/client';
import { logger } from '../utils/logger';

interface NotifyOptions {
  reply_markup?: InlineKeyboard;
}

/** Send a message to a specific Telegram chat id. Errors are logged, not thrown. */
export async function notifyTelegramId(
  telegramId: string,
  text: string,
  options?: NotifyOptions,
): Promise<boolean> {
  try {
    await bot.api.sendMessage(telegramId, text, options);
    return true;
  } catch (err) {
    logger.warn({ err, telegramId }, 'failed to notify telegram chat');
    return false;
  }
}

/** Send a message to a user by their DB id. */
export async function notifyUser(
  userId: string,
  text: string,
  options?: NotifyOptions,
): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return false;
  return notifyTelegramId(user.telegramId, text, options);
}
