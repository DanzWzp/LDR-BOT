import { Composer, InlineKeyboard } from 'grammy';
import { Deck, type QuestionSession } from '@prisma/client';
import type { MyContext } from '../../context';
import {
  advanceSession,
  cooldownRemainingHours,
  deckLabelKey,
  getAnswers,
  getDeckQuestions,
  getOrCreateSession,
  saveAnswer,
} from './questions.service';
import { questionsMenu, deckChooser } from '../../utils/keyboards';
import { translate } from '../../middleware/i18n';
import { esc } from '../../utils/format';
import { notifyUser } from '../../services/notify';
import { prisma } from '../../db/client';
import type { Language } from '../../config/constants';

export const questionsComposer = new Composer<MyContext>();

questionsComposer.command('questions', async (ctx) => {
  if (ctx.match?.trim() === 'start') {
    await ctx.reply(ctx.t('questions.choose_deck'), { reply_markup: deckChooser(ctx.t) });
    return;
  }
  await ctx.reply(ctx.t('questions.menu'), { reply_markup: questionsMenu(ctx.t) });
});

questionsComposer.callbackQuery('q:choose', async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply(ctx.t('questions.choose_deck'), { reply_markup: deckChooser(ctx.t) });
});

questionsComposer.callbackQuery(
  /^q:deck:(AARON_36|DEEP_TALK|FUTURE|FANTASY)$/,
  async (ctx) => {
    await ctx.answerCallbackQuery();
    await openQuestion(ctx, ctx.match[1] as Deck);
  },
);

questionsComposer.callbackQuery(/^q:answer:([a-z0-9]+):(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const sessionId = ctx.match[1]!;
  const index = Number(ctx.match[2]);
  const session = await prisma.questionSession.findUnique({ where: { id: sessionId } });
  if (!session) return;
  await presentToUser(ctx, session, index);
});

function presentToUser(ctx: MyContext, session: QuestionSession, index: number): Promise<unknown> {
  const question = getDeckQuestions(session.deck)[index];
  if (!question) return Promise.resolve();
  ctx.session.step = 'questions:answer';
  ctx.session.draft = { sessionId: session.id, index };
  return ctx.reply(
    ctx.t('questions.prompt', {
      number: index + 1,
      deck: ctx.t(deckLabelKey(session.deck)),
      question: esc(question),
    }),
  );
}

async function openQuestion(ctx: MyContext, deck: Deck): Promise<void> {
  const { couple, user, partner } = ctx;
  if (!couple || !user || !partner) return;

  const deckQs = getDeckQuestions(deck);
  const session = await getOrCreateSession(couple.id, deck);
  const index = session.currentIndex;

  if (index >= deckQs.length) {
    await ctx.reply(ctx.t('questions.deck_done'));
    return;
  }

  const answers = await getAnswers(session.id, index);
  if (answers.length === 0) {
    const cd = cooldownRemainingHours(session.lastAnsweredAt);
    if (cd > 0) {
      await ctx.reply(ctx.t('questions.cooldown', { hours: cd }));
      return;
    }
  }

  await presentToUser(ctx, session, index);

  // Invite the partner (unless they already answered this question).
  if (!answers.some((a) => a.userId === partner.id)) {
    const lang = (partner.language as Language | undefined) ?? 'id';
    const kb = new InlineKeyboard().text(
      translate(lang, 'questions.answer_btn'),
      `q:answer:${session.id}:${index}`,
    );
    await notifyUser(
      partner.id,
      translate(lang, 'questions.partner_started', { name: esc(user.name ?? '') }),
      { reply_markup: kb },
    );
  }
}

/** Step handler: a user submitted their private answer. */
export async function handleQuestionAnswer(ctx: MyContext): Promise<void> {
  const text = ctx.message?.text?.trim();
  const sessionId = ctx.session.draft.sessionId;
  const index = Number(ctx.session.draft.index);
  const userId = ctx.user?.id;
  if (!text || typeof sessionId !== 'string' || Number.isNaN(index) || !userId) return;

  ctx.session.step = undefined;
  ctx.session.draft = {};

  const result = await saveAnswer(sessionId, index, userId, text);
  if (result.alreadyAnswered) {
    await ctx.reply(ctx.t('questions.already_answered'));
    return;
  }

  if (result.total >= 2) {
    await reveal(ctx, sessionId, index);
  } else {
    await ctx.reply(ctx.t('questions.answered_waiting', { partner: esc(ctx.partner?.name ?? '') }));
  }
}

async function reveal(ctx: MyContext, sessionId: string, index: number): Promise<void> {
  const session = await prisma.questionSession.findUnique({ where: { id: sessionId } });
  if (!session) return;
  const question = getDeckQuestions(session.deck)[index] ?? '';

  const answers = (await getAnswers(sessionId, index)).sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );

  const nameFor = (uid: string): string =>
    uid === ctx.user?.id ? (ctx.user?.name ?? '') : (ctx.partner?.name ?? '');

  const build = (lang: Language): string => {
    const lines = [
      translate(lang, 'questions.reveal_title', { number: index + 1, question: esc(question) }),
      translate(lang, 'questions.both_done'),
    ];
    for (const a of answers) {
      lines.push(
        translate(lang, 'questions.reveal_line', {
          name: esc(nameFor(a.userId)),
          answer: esc(a.answer),
        }),
      );
    }
    return lines.join('\n');
  };

  await ctx.reply(build(ctx.lang));
  if (ctx.partner) {
    const lang = (ctx.partner.language as Language | undefined) ?? 'id';
    await notifyUser(ctx.partner.id, build(lang));
  }

  await advanceSession(sessionId, index + 1);
}
