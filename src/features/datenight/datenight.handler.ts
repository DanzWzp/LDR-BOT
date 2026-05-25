import { Composer } from 'grammy';
import type { MyContext } from '../../context';
import {
  getCouplePlaylist,
  getFilm,
  getGames,
  getRecipe,
  setPlaylist,
} from './datenight.service';
import { datenightAgain, datenightMenu } from '../../utils/keyboards';
import { esc } from '../../utils/format';

export const datenightComposer = new Composer<MyContext>();

async function showMenu(ctx: MyContext): Promise<void> {
  await ctx.reply(ctx.t('datenight.menu'), { reply_markup: datenightMenu(ctx.t) });
}

datenightComposer.command('datenight', async (ctx) => {
  const parts = (ctx.match ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts[0] === 'setplaylist' && parts[1]) {
    await savePlaylist(ctx, parts.slice(1).join(' '));
    return;
  }
  await showMenu(ctx);
});

datenightComposer.callbackQuery('date:menu', async (ctx) => {
  await ctx.answerCallbackQuery();
  await showMenu(ctx);
});

datenightComposer.callbackQuery('date:movie', async (ctx) => {
  await ctx.answerCallbackQuery();
  const film = await getFilm();
  const body = [
    ctx.t('datenight.movie_title'),
    ctx.t('datenight.movie_line', {
      title: esc(film.title),
      year: film.year || 'â',
      genre: esc(film.genre),
      note: esc(film.note),
    }),
    '',
    ctx.t('datenight.movie_watchparty'),
  ].join('\n');
  await ctx.reply(body, { reply_markup: datenightAgain(ctx.t, 'movie') });
});

datenightComposer.callbackQuery('date:music', async (ctx) => {
  await ctx.answerCallbackQuery();
  if (!ctx.couple) return;
  const url = await getCouplePlaylist(ctx.couple.id);
  await ctx.reply(
    url ? ctx.t('datenight.music_has', { url: esc(url) }) : ctx.t('datenight.music_none'),
    { reply_markup: datenightAgain(ctx.t, 'music') },
  );
});

datenightComposer.callbackQuery('date:cook', async (ctx) => {
  await ctx.answerCallbackQuery();
  const recipe = getRecipe();
  const ingredients = recipe.ingredients.map((i) => `â¢ ${esc(i)}`).join('\n');
  const steps = recipe.steps.map((s, i) => `${i + 1}. ${esc(s)}`).join('\n');
  const body = [
    ctx.t('datenight.cook_title'),
    ctx.t('datenight.cook_line', {
      name: esc(recipe.name),
      time: esc(recipe.time),
      ingredients,
      steps,
    }),
  ].join('\n\n');
  await ctx.reply(body, { reply_markup: datenightAgain(ctx.t, 'cook') });
});

datenightComposer.callbackQuery('date:game', async (ctx) => {
  await ctx.answerCallbackQuery();
  const games = getGames();
  const lines = [ctx.t('datenight.game_title'), ''];
  for (const g of games) {
    lines.push(ctx.t('datenight.game_line', { name: esc(g.name), desc: esc(g.desc), url: esc(g.url) }));
  }
  await ctx.reply(lines.join('\n\n'), { reply_markup: datenightAgain(ctx.t, 'game') });
});

async function savePlaylist(ctx: MyContext, url: string): Promise<void> {
  if (!ctx.couple) return;
  await setPlaylist(ctx.couple.id, url);
  await ctx.reply(ctx.t('datenight.playlist_saved'));
}
