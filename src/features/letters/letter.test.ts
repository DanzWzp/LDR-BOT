import { describe, it, expect } from 'vitest';
import { deliveryLabel } from './letter.service';

describe('letter delivery label', () => {
  it('formats the deliver date as yyyy-LL-dd', () => {
    expect(deliveryLabel(new Date('2025-12-31T09:00:00Z'))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
