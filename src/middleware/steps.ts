import { Composer } from 'grammy';
import type { MyContext, Step } from '../context';
import { handleEnterCode } from '../features/pairing/pairing.handler';
import {
  handleAnniversary,
  handleCity,
  handleName,
  handleTimezone,
} from '../features/pairing/onboarding';
import { handleSetActivity } from '../features/status/status.handler';
import { handleDiaryWrite } from '../features/diary/diary.handler';
import { handleLetterContent, handleLetterDate } from '../features/letters/letter.handler';
import { handleSetMeetup } from '../features/missyou/missyou.handler';
import { handleMoodNote } from '../features/mood/mood.handler';
import {
  handlePromiseDescription,
  handlePromiseTarget,
  handlePromiseTitle,
} from '../features/promises/promise.handler';
import { handleQuestionAnswer } from '../features/questions/questions.handler';

const handlers: Record<Step, (ctx: MyContext) => Promise<void>> = {
  'pairing:enter_code': handleEnterCode,
  'onboarding:name': handleName,
  'onboarding:timezone': handleTimezone,
  'onboarding:city': handleCity,
  'onboarding:anniversary': handleAnniversary,
  'status:activity': handleSetActivity,
  'diary:write': handleDiaryWrite,
  'letter:content': handleLetterContent,
  'letter:date': handleLetterDate,
  'miss:meetup': handleSetMeetup,
  'mood:note': handleMoodNote,
  'promise:title': handlePromiseTitle,
  'promise:description': handlePromiseDescription,
  'promise:target': handlePromiseTarget,
  'questions:answer': handleQuestionAnswer,
};

/**
 * Routes incoming messages to the active multi-step flow handler. A real
 * command (other than /skip) interrupts and aborts the flow; /cancel aborts
 * explicitly. When no flow is active, control passes downstream.
 */
export const stepRouter = new Composer<MyContext>();

stepRouter.on('message', async (ctx, next) => {
  const step = ctx.session.step;
  if (!step) {
    await next();
    return;
  }

  const text = ctx.message.text;
  if (text === '/cancel') {
    ctx.session.step = undefined;
    ctx.session.draft = {};
    await ctx.reply(ctx.t('common.cancelled'));
    return;
  }
  if (text && text.startsWith('/') && text !== '/skip') {
    ctx.session.step = undefined;
    ctx.session.draft = {};
    await next();
    return;
  }

  await handlers[step](ctx);
});
