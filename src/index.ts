import express from 'express';
import { webhookCallback } from 'grammy';
import { env } from './config/env';
import { bot, setBotCommands } from './bot';
import { prisma } from './db/client';
import { logger } from './utils/logger';
import { registerScheduler } from './services/scheduler';

async function main(): Promise<void> {
  const app = express();

  // Railway / uptime healthcheck.
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const stopScheduler = registerScheduler();
  let server: ReturnType<typeof app.listen> | undefined;

  if (env.BOT_MODE === 'webhook') {
    app.use(express.json());
    app.post('/webhook', webhookCallback(bot, 'express'));
    await bot.init();
    await bot.api.setWebhook(`${env.WEBHOOK_URL}/webhook`);
    server = app.listen(env.PORT, () => {
      logger.info({ port: env.PORT }, 'Bot started in webhook mode');
    });
  } else {
    server = app.listen(env.PORT, () => {
      logger.info({ port: env.PORT }, 'health server listening (polling mode)');
    });
    await bot.api.deleteWebhook({ drop_pending_updates: false }).catch(() => undefined);
    // bot.start() resolves only when the bot stops; do not await it here.
    void bot.start({
      onStart: (info) => logger.info({ username: info.username }, 'Bot started in polling mode'),
    });
  }

  await setBotCommands().catch((err) => logger.warn({ err }, 'failed to set bot commands'));

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'graceful shutdown');
    stopScheduler();
    await bot.stop().catch(() => undefined);
    server?.close();
    await prisma.$disconnect().catch(() => undefined);
    process.exit(0);
  };

  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((err) => {
  logger.error({ err }, 'fatal startup error');
  process.exit(1);
});
