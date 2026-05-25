import { z } from 'zod';
import { prisma } from '../../db/client';
import { env, hasTmdb } from '../../config/env';
import { logger } from '../../utils/logger';
import recipes from '../../data/recipes.json';
import games from '../../data/games.json';
import films from '../../data/films.json';

export interface Recipe {
  name: string;
  time: string;
  ingredients: string[];
  steps: string[];
}
export interface Game {
  name: string;
  url: string;
  desc: string;
}
export interface Film {
  title: string;
  year: number;
  genre: string;
  note: string;
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

export function getRecipe(): Recipe {
  return pickRandom(recipes as Recipe[]);
}

export function getGames(): Game[] {
  return games as Game[];
}

const tmdbSchema = z.object({
  results: z
    .array(
      z.object({
        title: z.string(),
        release_date: z.string().optional(),
        overview: z.string().optional(),
      }),
    )
    .min(1),
});

async function getFilmFromTmdb(): Promise<Film | null> {
  if (!hasTmdb()) return null;
  const page = 1 + Math.floor(Math.random() * 5);
  const url = new URL('https://api.themoviedb.org/3/movie/popular');
  url.searchParams.set('api_key', env.TMDB_API_KEY as string);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('page', String(page));
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const parsed = tmdbSchema.safeParse(await res.json());
    if (!parsed.success) return null;
    const movie = pickRandom(parsed.data.results);
    const year = movie.release_date ? Number(movie.release_date.slice(0, 4)) : 0;
    const note = movie.overview ? movie.overview.slice(0, 160) : 'â';
    return { title: movie.title, year, genre: 'Film', note };
  } catch (err) {
    logger.warn({ err }, 'tmdb lookup failed');
    return null;
  }
}

/** A film suggestion from TMDB when configured, otherwise the seed list. */
export async function getFilm(): Promise<Film> {
  return (await getFilmFromTmdb()) ?? pickRandom(films as Film[]);
}

export async function getCouplePlaylist(coupleId: string): Promise<string | null> {
  const couple = await prisma.couple.findUnique({ where: { id: coupleId } });
  return couple?.playlistUrl ?? null;
}

export async function setPlaylist(coupleId: string, url: string): Promise<void> {
  await prisma.couple.update({ where: { id: coupleId }, data: { playlistUrl: url } });
}
