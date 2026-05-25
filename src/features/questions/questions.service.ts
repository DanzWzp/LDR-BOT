import { type QuestionAnswer, type QuestionSession, Deck } from '@prisma/client';
import { prisma } from '../../db/client';
import { QUESTION_COOLDOWN_HOURS } from '../../config/constants';
import { AARON_36 } from './aaron36';
import deepTalk from '../../data/decks/deep_talk.json';
import future from '../../data/decks/future.json';
import fantasy from '../../data/decks/fantasy.json';

const DECKS: Record<Deck, readonly string[]> = {
  [Deck.AARON_36]: AARON_36,
  [Deck.DEEP_TALK]: deepTalk,
  [Deck.FUTURE]: future,
  [Deck.FANTASY]: fantasy,
};

export function getDeckQuestions(deck: Deck): readonly string[] {
  return DECKS[deck];
}

export function deckLabelKey(deck: Deck): string {
  switch (deck) {
    case Deck.AARON_36:
      return 'questions.deck_aaron';
    case Deck.DEEP_TALK:
      return 'questions.deck_deep';
    case Deck.FUTURE:
      return 'questions.deck_future';
    case Deck.FANTASY:
      return 'questions.deck_fantasy';
  }
}

export async function getOrCreateSession(coupleId: string, deck: Deck): Promise<QuestionSession> {
  const existing = await prisma.questionSession.findFirst({ where: { coupleId, deck } });
  if (existing) return existing;
  return prisma.questionSession.create({ data: { coupleId, deck } });
}

export async function getAnswers(sessionId: string, index: number): Promise<QuestionAnswer[]> {
  return prisma.questionAnswer.findMany({ where: { sessionId, questionIndex: index } });
}

export interface SaveAnswerResult {
  alreadyAnswered: boolean;
  total: number; // answers now recorded for this question
}

export async function saveAnswer(
  sessionId: string,
  index: number,
  userId: string,
  answer: string,
): Promise<SaveAnswerResult> {
  const existing = await prisma.questionAnswer.findFirst({
    where: { sessionId, questionIndex: index, userId },
  });
  if (existing) {
    const total = await prisma.questionAnswer.count({
      where: { sessionId, questionIndex: index },
    });
    return { alreadyAnswered: true, total };
  }
  await prisma.questionAnswer.create({ data: { sessionId, questionIndex: index, userId, answer } });
  const total = await prisma.questionAnswer.count({ where: { sessionId, questionIndex: index } });
  return { alreadyAnswered: false, total };
}

export async function advanceSession(sessionId: string, nextIndex: number): Promise<void> {
  await prisma.questionSession.update({
    where: { id: sessionId },
    data: { currentIndex: nextIndex, lastAnsweredAt: new Date() },
  });
}

/** Hours remaining before the next fresh question can be started (0 if ready). */
export function cooldownRemainingHours(
  lastAnsweredAt: Date | null,
  now: Date = new Date(),
): number {
  if (!lastAnsweredAt) return 0;
  const elapsed = (now.getTime() - lastAnsweredAt.getTime()) / 3_600_000;
  const remaining = QUESTION_COOLDOWN_HOURS - elapsed;
  return remaining > 0 ? Math.ceil(remaining) : 0;
}
