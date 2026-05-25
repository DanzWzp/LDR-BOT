import { InlineKeyboard } from 'grammy';
import type { TranslateFn } from '../context';
import { MOOD_EMOJIS } from '../config/constants';

// Callback-data convention: "<feature>:<action>[:<arg>]"

export function pairingMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('pairing.generate_btn'), 'pair:gen')
    .row()
    .text(t('pairing.enter_btn'), 'pair:enter');
}

export function cancelKeyboard(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard().text(t('common.cancel_btn'), 'flow:cancel');
}

export function statusMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard().text(t('status.set_activity_btn'), 'status:setact');
}

export function diaryMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('diary.write_btn'), 'diary:write')
    .row()
    .text(t('diary.today_btn'), 'diary:today')
    .text(t('diary.memory_btn'), 'diary:memory');
}

export function missMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard().text(t('miss.set_meetup_btn'), 'miss:setmeetup');
}

export function datenightMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('datenight.movie_btn'), 'date:movie')
    .text(t('datenight.music_btn'), 'date:music')
    .row()
    .text(t('datenight.cook_btn'), 'date:cook')
    .text(t('datenight.game_btn'), 'date:game');
}

export function datenightAgain(t: TranslateFn, category: string): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('datenight.again_btn'), `date:${category}`)
    .text(t('common.back_btn'), 'date:menu');
}

export function letterMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('letter.new_btn'), 'letter:new')
    .row()
    .text(t('letter.pending_btn'), 'letter:pending')
    .text(t('letter.received_btn'), 'letter:received');
}

export function questionsMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard().text(t('questions.start_btn'), 'q:choose');
}

export function deckChooser(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('questions.deck_aaron'), 'q:deck:AARON_36')
    .row()
    .text(t('questions.deck_deep'), 'q:deck:DEEP_TALK')
    .text(t('questions.deck_future'), 'q:deck:FUTURE')
    .row()
    .text(t('questions.deck_fantasy'), 'q:deck:FANTASY');
}

export function moodMenu(): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (let scale = 1; scale <= 5; scale++) {
    kb.text(MOOD_EMOJIS[scale] ?? String(scale), `mood:set:${scale}`);
  }
  return kb;
}

export function moodHistoryButton(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard().text(t('mood.history_btn'), 'mood:history');
}

export function timerTypeMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('timer.type_sleep'), 'timer:type:SLEEP')
    .text(t('timer.type_workout'), 'timer:type:WORKOUT')
    .row()
    .text(t('timer.type_study'), 'timer:type:STUDY')
    .text(t('timer.type_meal'), 'timer:type:MEAL');
}

export function timerDurationMenu(type: string): InlineKeyboard {
  const presets: Record<string, number[]> = {
    SLEEP: [60, 240, 360, 480],
    WORKOUT: [15, 30, 45, 60],
    STUDY: [25, 50, 75, 100],
    MEAL: [15, 30, 45, 60],
  };
  const kb = new InlineKeyboard();
  const minutes = presets[type] ?? [15, 30, 45, 60];
  minutes.forEach((m, i) => {
    kb.text(`${m}m`, `timer:dur:${type}:${m}`);
    if ((i + 1) % 2 === 0) kb.row();
  });
  return kb;
}

export function timerJoinButton(t: TranslateFn, timerId: string): InlineKeyboard {
  return new InlineKeyboard().text(t('timer.join_btn'), `timer:join:${timerId}`);
}

export function promiseMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('promise.add_btn'), 'promise:add')
    .text(t('promise.list_btn'), 'promise:list');
}

export function settingsMenu(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('settings.lang_btn'), 'settings:lang')
    .row()
    .text(t('settings.delete_btn'), 'settings:delete');
}

export function deleteConfirm(t: TranslateFn): InlineKeyboard {
  return new InlineKeyboard()
    .text(t('settings.delete_yes'), 'settings:delete:yes')
    .row()
    .text(t('common.cancel_btn'), 'settings:cancel');
}
