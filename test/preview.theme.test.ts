import { describe, expect, it } from 'vitest';
import { fieldOf, known } from '../src/lib/preview';

describe('theme fields', () => {
  it('takes a theme field from the theme editor list', () => {
    expect(fieldOf('theme.boardBackground').t).toBe('colour');
    expect(fieldOf('theme.keyShape').t).toBe('enum');
    expect(fieldOf('theme.boardBackground').k).toBe('boardBackground');
  });
  it('knows the listed theme fields and no others', () => {
    expect(known('theme.boardGradient')).toBe(true);
    expect(known('theme.nope')).toBe(false);
  });
});
