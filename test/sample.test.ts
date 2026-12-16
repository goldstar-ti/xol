import { describe, expect, it } from 'vitest';
import { sample } from '../src/lib/sample';

const ids = Array.from({ length: 100 }, (_, i) => `setting:s${i}`);

describe('sample', () => {
  it('returns 30 distinct ids from the input, and the same ones every time', () => {
    const a = sample(ids, 'look');
    expect(a).toHaveLength(30);
    expect(new Set(a).size).toBe(30);
    expect(a.every(x => ids.includes(x))).toBe(true);
    expect(sample(ids, 'look')).toEqual(a);
  });
  it('does not depend on the order of the input', () => expect(sample([...ids].reverse(), 'look')).toEqual(sample(ids, 'look')));
  it('differs between seeds', () => expect(sample(ids, 'look')).not.toEqual(sample(ids, 'feel')));
  it('returns every id when there are fewer than n', () => expect(sample(ids.slice(0, 5), 'x').sort()).toEqual(ids.slice(0, 5).sort()));
});
