import { describe, it, expect } from 'vitest';
import { generateCodeString } from './pairing.service';
import { PAIRING_CODE_ALPHABET, PAIRING_CODE_LENGTH } from '../../config/constants';

describe('generateCodeString', () => {
  it('produces a code of the configured length', () => {
    expect(generateCodeString()).toHaveLength(PAIRING_CODE_LENGTH);
    expect(generateCodeString(8)).toHaveLength(8);
  });

  it('only uses characters from the unambiguous alphabet', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateCodeString();
      for (const ch of code) {
        expect(PAIRING_CODE_ALPHABET).toContain(ch);
      }
    }
  });

  it('excludes ambiguous characters (0,O,1,I)', () => {
    expect(PAIRING_CODE_ALPHABET).not.toContain('0');
    expect(PAIRING_CODE_ALPHABET).not.toContain('O');
    expect(PAIRING_CODE_ALPHABET).not.toContain('1');
    expect(PAIRING_CODE_ALPHABET).not.toContain('I');
  });
});
