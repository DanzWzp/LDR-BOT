import { describe, it, expect } from 'vitest';
import { getGames, getRecipe, pickRandom } from './datenight.service';

describe('datenight content', () => {
  it('pickRandom returns an element of the array', () => {
    const arr = ['a', 'b', 'c'];
    for (let i = 0; i < 50; i++) {
      expect(arr).toContain(pickRandom(arr));
    }
  });

  it('getRecipe returns a complete recipe', () => {
    const r = getRecipe();
    expect(r.name).toBeTruthy();
    expect(r.ingredients.length).toBeGreaterThan(0);
    expect(r.steps.length).toBeGreaterThan(0);
  });

  it('getGames returns a non-empty list with urls', () => {
    const games = getGames();
    expect(games.length).toBeGreaterThan(0);
    for (const g of games) expect(g.url).toMatch(/^https?:\/\//);
  });
});
