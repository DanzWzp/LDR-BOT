import { Composer } from 'grammy';
import type { MyContext } from '../../context';
import { getCurrentStatus, getLatestMood, setActivity } from './status.service';
import { getWeather } from '../../services/weather';
import { statusMenu } from '../../utils/keyboards';
import { localTime, relativeFromNow, esc } from '../../utils/format';
import { MOOD_EMOJIS } from '../../config/constants';

export const statusComposer = new Composer<MyContext>();

async function renderStatus(ctx: MyContext): Promise<void> {
  const partner = ctx.partner;
  if (!partner) return;

  if (!partner.timezone) {
    await ctx.reply(ctx.t('status.partner_no_profile'), { reply_markup: statusMenu(ctx.t) });
    return;
  }

  const lines: string[] = [ctx.t('status.title', { name: esc(partner.name ?? '') })];

  lines.push(
    ctx.t('status.local_time', {
      time: localTime(partner.timezone),
      zone: esc(partner.timezone),
    }),
  );

  const weather = await getWeather(partner.lat, partner.lon, partner.city);
  lines.push(
    weather
      ? ctx.t('status.weather', { temp: weather.temp, desc: esc(weather.description) })
      : ctx.t('status.no_weather'),
  );

  const status = await getCurrentStatus(partner.id);
  lines.push(
    status?.activity
      ? ctx.t('status.activity', { activity: esc(status.activity) })
      : ctx.t('status.no_activity'),
  );

  const mood = await getLatestMood(partner.id);
  if (mood) {
    lines.push(
      ctx.t('status.mood', {
        emoji: MOOD_EMOJIS[mood.scale] ?? mood.emoji,
        label: ctx.t(`mood.scale.${mood.scale}`),
      }),
    );
  } else {
    lines.push(ctx.t('status.no_mood'));
  }

  if (status?.updatedAt) {
    lines.push(ctx.t('status.last_update', { when: relativeFromNow(status.updatedAt) }));
  }

  await ctx.reply(lines.join('\n'), { reply_markup: statusMenu(ctx.t) });
}

statusComposer.command('status', renderStatus);

statusComposer.callbackQuery('status:setact', async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.step = 'status:activity';
  await ctx.reply(ctx.t('status.set_activity_prompt'));
});

/** Step handler: user sent their current activity text. */
export async function handleSetActivity(ctx: MyContext): Promise<void> {
  const userId = ctx.user?.id;
  const activity = ctx.message?.text?.trim();
  if (!userId || !activity) return;
  await setActivity(userId, activity);
  ctx.session.step = undefined;
  await ctx.reply(ctx.t('status.activity_saved', { activity: esc(activity) }));
}
