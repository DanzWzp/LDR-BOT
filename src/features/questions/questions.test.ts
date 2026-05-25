import { describe, it, expect } from 'vitest';
import { Deck } from '@prisma/client';
import { AARON_36 } from './aaron36';
import { cooldownRemainingHours, deckLabelKey, getDeckQuestions } from './questions.service';

describe('question decks', () => {
  it('Aaron deck has exactly 36 questions', () => {
    expect(AARON_36).toHaveLength(36);
    expect(getDeckQuestions(Deck.AARON_36)).toHaveLength(36);
  });

  it('every deck is non-empty and maps to a label key', () => {
    for (const deck of Object.values(Deck)) {
      expect(getDeckQuestions(deck).length).toBeGreaterThan(0);
      expect(deckLabelKey(deck)).toMatch(/^questions\.deck_/);
    }
  });
});

describe('cooldownRemainingHours', () => {
  const now = new Date('2024-01-02T00:00:00Z');

  it('returns 0 when never answered', () => {
    expect(cooldownRemainingHours(null, now)).toBe(0);
  });

  it('returns 0 once 24h have passed', () => {
    expect(cooldownRemainingHours(new Date('2024-01-01T00:00:00Z'), now)).toBe(0);
  });

  it('returns remaining hours within the cooldown window', () => {
    expect(cooldownRemainingHours(new Date('2024-01-01T18:00:00Z'), now)).toBe(18);
  });
});
