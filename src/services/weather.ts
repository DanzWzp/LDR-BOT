import { z } from 'zod';
import { env, hasWeather } from '../config/env';
import { WEATHER_CACHE_MIN } from '../config/constants';
import { logger } from '../utils/logger';

export interface WeatherResult {
  temp: number;
  description: string;
  icon: string;
}

const owmSchema = z.object({
  main: z.object({ temp: z.number() }),
  weather: z
    .array(z.object({ description: z.string(), icon: z.string() }))
    .min(1),
});

interface CacheEntry {
  at: number;
  data: WeatherResult | null;
}
const cache = new Map<string, CacheEntry>();

/**
 * Fetch current weather, preferring lat/lon over city. Cached per location for
 * WEATHER_CACHE_MIN minutes. Returns null when no API key or on failure.
 */
export async function getWeather(
  lat: number | null,
  lon: number | null,
  city: string | null,
): Promise<WeatherResult | null> {
  if (!hasWeather()) return null;

  const key = lat != null && lon != null ? `${lat},${lon}` : (city ?? '').toLowerCase();
  if (!key) return null;

  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < WEATHER_CACHE_MIN * 60_000) {
    return cached.data;
  }

  const url = new URL('https://api.openweathermap.org/data/2.5/weather');
  url.searchParams.set('appid', env.OPENWEATHER_API_KEY as string);
  url.searchParams.set('units', 'metric');
  url.searchParams.set('lang', 'id');
  if (lat != null && lon != null) {
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lon));
  } else {
    url.searchParams.set('q', city as string);
  }

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      logger.warn({ status: res.status, city }, 'weather lookup failed');
      cache.set(key, { at: Date.now(), data: null });
      return null;
    }
    const parsed = owmSchema.safeParse(await res.json());
    if (!parsed.success) {
      cache.set(key, { at: Date.now(), data: null });
      return null;
    }
    const w = parsed.data;
    const data: WeatherResult = {
      temp: Math.round(w.main.temp),
      description: w.weather[0]!.description,
      icon: w.weather[0]!.icon,
    };
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch (err) {
    logger.warn({ err }, 'weather request error');
    return null;
  }
}
