import { Composer } from 'grammy';
import { MediaType } from '@prisma/client';
import { DateTime } from 'luxon';
import type { MyContext } from '../../context';
import {
  createMediaEntry,
  createTextEntry,
  getMemoryEntry,
  getTodayEntries,
} from './diary.service';
import { diaryMenu } from '../../utils/keyboards';
import { downloadTelegramFile, signedUrl, storageEnabled, uploadMedia } from '../../services/storage';
import { esc, formatDate } from '../../utils/format';

export const diaryComposer = new Composer<MyContext>();

async function showMenu(ctx: MyContext): Promise<void> {
  await ctx.reply(ctx.t('diary.menu'), { reply_markup: diaryMenu(ctx.t) });
}

function authorName(ctx: MyContext, authorId: string): string {
  if (authorId === ctx.user?.id) return ctx.user?.name ?? 'Kamu';
  return ctx.partner?.name ?? 'Pasangan';
}

function entryContent(ctx: MyContext, mediaType: MediaType, content: string | null): string {
  if (mediaType === MediaType.PHOTO) {
    return ctx.t('diary.media_photo') + (content ? ` ${esc(content)}` : '');
  }
  if (mediaType === MediaType.VOICE) return ctx.t('diary.media_voice');
  return esc(content ?? '');
}

diaryComposer.command('diary', async (ctx) => {
  const arg = ctx.match?.trim();
  if (arg === 'write') return startWrite(ctx);
  if (arg === 'today') return showToday(ctx);
  if (arg === 'memory') return showMemory(ctx);
  return showMenu(ctx);
});

diaryComposer.callbackQuery('diary:write', async (ctx) => {
  await ctx.answerCallbackQuery();
  await startWrite(ctx);
});
diaryComposer.callbackQuery('diary:today', async (ctx) => {
  await ctx.answerCallbackQuery();
  await showToday(ctx);
});
diaryComposer.callbackQuery('diary:memory', async (ctx) => {
  await ctx.answerCallbackQuery();
  await showMemory(ctx);
});

async function startWrite(ctx: MyContext): Promise<void> {
  ctx.session.step = 'diary:write';
  await ctx.reply(ctx.t('diary.write_prompt'));
}

async function showToday(ctx: MyContext): Promise<void> {
  if (!ctx.couple || !ctx.user) return;
  const zone = ctx.user.timezone ?? 'UTC';
  const entries = await getTodayEntries(ctx.couple.id, zone);
  if (entries.length === 0) {
    await ctx.reply(ctx.t('diary.today_empty'), { reply_markup: diaryMenu(ctx.t) });
    return;
  }

  const lines = [ctx.t('diary.today_title')];
  for (const e of entries) {
    lines.push(
      ctx.t('diary.entry_line', {
        author: esc(authorName(ctx, e.authorId)),
        time: DateTime.fromJSDate(e.createdAt).setZone(zone).toFormat('HH:mm'),
        content: entryContent(ctx, e.mediaType, e.content),
      }),
    );
  }
  await ctx.reply(lines.join('\n\n'));

  // Re-send any stored media so both partners can actually see/hear it.
  for (const e of entries) {
    if (!e.mediaUrl) continue;
    const url = await signedUrl(e.mediaUrl);
    if (!url) continue;
    if (e.mediaType === MediaType.PHOTO) {
      await ctx.replyWithPhoto(url, { caption: e.content ?? undefined });
    } else if (e.mediaType === MediaType.VOICE) {
      await ctx.replyWithVoice(url);
    }
  }
}

async function showMemory(ctx: MyContext): Promise<void> {
  if (!ctx.couple) return;
  const entry = await getMemoryEntry(ctx.couple.id);
  if (!entry) {
    await ctx.reply(ctx.t('diary.memory_none'));
    return;
  }
  const when = formatDate(entry.createdAt, ctx.user?.timezone ?? undefined);
  const body = ctx.t('diary.entry_line', {
    author: esc(authorName(ctx, entry.authorId)),
    time: DateTime.fromJSDate(entry.createdAt).toFormat('HH:mm'),
    content: entryContent(ctx, entry.mediaType, entry.content),
  });
  await ctx.reply(`${ctx.t('diary.memory_title', { when })}\n\n${body}`);

  if (entry.mediaUrl) {
    const url = await signedUrl(entry.mediaUrl);
    if (url && entry.mediaType === MediaType.PHOTO) {
      await ctx.replyWithPhoto(url, { caption: entry.content ?? undefined });
    } else if (url && entry.mediaType === MediaType.VOICE) {
      await ctx.replyWithVoice(url);
    }
  }
}

async function storeMedia(
  ctx: MyContext,
  fileId: string,
  ext: string,
  mime: string,
): Promise<string | null> {
  if (!storageEnabled()) return null;
  const file = await ctx.api.getFile(fileId);
  if (!file.file_path) return null;
  const buffer = await downloadTelegramFile(file.file_path);
  if (!buffer) return null;
  return uploadMedia(buffer, ext, mime);
}

/** Step handler: capture a diary entry (text / photo / voice). */
export async function handleDiaryWrite(ctx: MyContext): Promise<void> {
  const msg = ctx.message;
  const couple = ctx.couple;
  const userId = ctx.user?.id;
  if (!msg || !couple || !userId) return;
  ctx.session.step = undefined;

  if (msg.photo && msg.photo.length > 0) {
    const fileId = msg.photo[msg.photo.length - 1]!.file_id;
    const path = await storeMedia(ctx, fileId, 'jpg', 'image/jpeg');
    if (path) {
      await createMediaEntry(couple.id, userId, MediaType.PHOTO, path, msg.caption ?? null);
      await ctx.reply(ctx.t('diary.saved'));
    } else {
      if (msg.caption) await createTextEntry(couple.id, userId, msg.caption);
      await ctx.reply(ctx.t('diary.saved_no_storage'));
    }
    return;
  }

  if (msg.voice) {
    const path = await storeMedia(ctx, msg.voice.file_id, 'ogg', 'audio/ogg');
    if (path) {
      await createMediaEntry(couple.id, userId, MediaType.VOICE, path, null);
      await ctx.reply(ctx.t('diary.saved'));
    } else {
      await ctx.reply(ctx.t('diary.saved_no_storage'));
    }
    return;
  }

  const text = msg.text?.trim();
  if (text) {
    await createTextEntry(couple.id, userId, text);
    await ctx.reply(ctx.t('diary.saved'));
    return;
  }

  await ctx.reply(ctx.t('common.not_understood'));
}
