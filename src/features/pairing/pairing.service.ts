import { DateTime } from 'luxon';
import { prisma } from '../../db/client';
import {
  PAIRING_CODE_ALPHABET,
  PAIRING_CODE_LENGTH,
  PAIRING_CODE_TTL_MIN,
} from '../../config/constants';
import { findCoupleForUser } from '../../middleware/auth';
import type { Couple } from '@prisma/client';

/** Generate a random pairing code string (pure, testable). */
export function generateCodeString(length = PAIRING_CODE_LENGTH): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * PAIRING_CODE_ALPHABET.length);
    out += PAIRING_CODE_ALPHABET[idx];
  }
  return out;
}

/** Create and persist a fresh pairing code for a user (15-min TTL). */
export async function createPairingCode(userId: string): Promise<string> {
  // Clear any previous codes from this user so only the latest is valid.
  await prisma.pairingCode.deleteMany({ where: { userId } });

  const expiresAt = DateTime.now().plus({ minutes: PAIRING_CODE_TTL_MIN }).toJSDate();
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateCodeString();
    const existing = await prisma.pairingCode.findUnique({ where: { code } });
    if (!existing) {
      await prisma.pairingCode.create({ data: { code, userId, expiresAt } });
      return code;
    }
  }
  throw new Error('Could not generate a unique pairing code');
}

export type RedeemResult =
  | { ok: true; couple: Couple; ownerId: string }
  | { ok: false; reason: 'invalid' | 'expired' | 'self' | 'already_paired' | 'partner_busy' };

/** Redeem a pairing code, creating a Couple on success. */
export async function redeemCode(code: string, redeemerId: string): Promise<RedeemResult> {
  const normalized = code.trim().toUpperCase();
  const record = await prisma.pairingCode.findUnique({ where: { code: normalized } });
  if (!record) return { ok: false, reason: 'invalid' };
  if (record.expiresAt.getTime() < Date.now()) {
    await prisma.pairingCode.delete({ where: { id: record.id } }).catch(() => undefined);
    return { ok: false, reason: 'expired' };
  }
  if (record.userId === redeemerId) return { ok: false, reason: 'self' };

  if (await findCoupleForUser(redeemerId)) return { ok: false, reason: 'already_paired' };
  if (await findCoupleForUser(record.userId)) return { ok: false, reason: 'partner_busy' };

  const couple = await prisma.couple.create({
    data: { user1Id: record.userId, user2Id: redeemerId },
  });
  await prisma.pairingCode.deleteMany({ where: { userId: record.userId } });

  return { ok: true, couple, ownerId: record.userId };
}
