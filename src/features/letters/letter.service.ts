import type { Letter } from '@prisma/client';
import { prisma } from '../../db/client';
import { translate } from '../../middleware/i18n';
import { esc, formatDate } from '../../utils/format';
import { notifyUser } from '../../services/notify';
import type { Language } from '../../config/constants';

export async function createLetter(
  coupleId: string,
  authorId: string,
  recipientId: string,
  content: string,
  deliverAt: Date,
): Promise<Letter> {
  return prisma.letter.create({
    data: { coupleId, authorId, recipientId, content, deliverAt },
  });
}

/** Letters the user wrote that haven't been delivered yet (content omitted). */
export async function getPending(authorId: string): Promise<Letter[]> {
  return prisma.letter.findMany({
    where: { authorId, delivered: false },
    orderBy: { deliverAt: 'asc' },
  });
}

/** Letters delivered to the user. */
export async function getReceived(recipientId: string): Promise<Letter[]> {
  return prisma.letter.findMany({
    where: { recipientId, delivered: true },
    orderBy: { deliverAt: 'desc' },
  });
}

/**
 * Deliver all due letters: mark delivered and push to the recipient.
 * Returns the number delivered. Intended to be called by the scheduler.
 */
export async function deliverDueLetters(now: Date = new Date()): Promise<number> {
  const due = await prisma.letter.findMany({
    where: { delivered: false, deliverAt: { lte: now } },
  });
  let delivered = 0;
  for (const letter of due) {
    await prisma.letter.update({ where: { id: letter.id }, data: { delivered: true } });
    const author = await prisma.user.findUnique({ where: { id: letter.authorId } });
    const recipient = await prisma.user.findUnique({ where: { id: letter.recipientId } });
    const lang = (recipient?.language as Language | undefined) ?? 'id';
    const text = translate(lang, 'letter.delivered', {
      author: esc(author?.name ?? ''),
      content: esc(letter.content),
    });
    const ok = await notifyUser(letter.recipientId, text);
    if (ok) delivered++;
  }
  return delivered;
}

/** Format a yyyy-LL-dd label for a delivery date. */
export function deliveryLabel(date: Date): string {
  return formatDate(date);
}
