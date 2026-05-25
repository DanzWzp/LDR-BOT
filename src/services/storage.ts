import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, hasStorage } from '../config/env';
import { logger } from '../utils/logger';

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient | null {
  if (!hasStorage()) return null;
  if (!client) {
    client = createClient(env.SUPABASE_URL as string, env.SUPABASE_SERVICE_KEY as string, {
      auth: { persistSession: false },
    });
  }
  return client;
}

/** Whether media uploads are available in this deployment. */
export function storageEnabled(): boolean {
  return hasStorage();
}

/**
 * Upload a media buffer to the configured bucket.
 * Returns the storage path on success, or null on failure / when disabled.
 */
export async function uploadMedia(
  buffer: Buffer,
  ext: string,
  contentType: string,
  folder = 'diary',
): Promise<string | null> {
  const c = getClient();
  if (!c) return null;
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const { error } = await c.storage.from(env.SUPABASE_BUCKET).upload(path, buffer, {
    contentType,
    upsert: false,
  });
  if (error) {
    logger.error({ err: error.message }, 'supabase upload failed');
    return null;
  }
  return path;
}

/** Create a short-lived signed URL for a private object. */
export async function signedUrl(path: string, expiresSec = 3600): Promise<string | null> {
  const c = getClient();
  if (!c) return null;
  const { data, error } = await c.storage
    .from(env.SUPABASE_BUCKET)
    .createSignedUrl(path, expiresSec);
  if (error || !data) {
    logger.warn({ err: error?.message }, 'signed url failed');
    return null;
  }
  return data.signedUrl;
}

/** Download a Telegram file (by its file_path) into a Buffer. */
export async function downloadTelegramFile(filePath: string): Promise<Buffer | null> {
  const url = `https://api.telegram.org/file/bot${env.BOT_TOKEN}/${filePath}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch (err) {
    logger.warn({ err }, 'telegram file download failed');
    return null;
  }
}
