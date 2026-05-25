/**
 * Prisma seed entry point.
 *
 * The "content" data for this bot (question decks, recipes, 2-player games,
 * comfort messages, fallback films) is intentionally kept as static files under
 * `src/data` and `src/features/questions/aaron36.ts` and loaded at runtime â
 * there are no DB tables for that catalogue data, so nothing is inserted here.
 *
 * This script verifies those data files load and parse correctly so that a
 * `prisma db seed` acts as a fast smoke test of the seed catalogue.
 */
import recipes from '../src/data/recipes.json';
import games from '../src/data/games.json';
import comfort from '../src/data/comfort.json';
import films from '../src/data/films.json';
import deepTalk from '../src/data/decks/deep_talk.json';
import future from '../src/data/decks/future.json';
import fantasy from '../src/data/decks/fantasy.json';
import { AARON_36 } from '../src/features/questions/aaron36';

function main(): void {
  const summary = {
    'Aaron 36 questions': AARON_36.length,
    'Deep Talk deck': deepTalk.length,
    'Future deck': future.length,
    'Fantasy deck': fantasy.length,
    Recipes: recipes.length,
    'Two-player games': games.length,
    'Comfort messages': comfort.length,
    'Fallback films': films.length,
  };

  console.log('â Seed catalogue loaded:');
  for (const [name, count] of Object.entries(summary)) {
    console.log(`   â¢ ${name}: ${count}`);
  }

  if (AARON_36.length !== 36) {
    throw new Error(`Expected 36 Aaron questions, found ${AARON_36.length}`);
  }
  console.log('â All seed data is valid.');
}

main();
