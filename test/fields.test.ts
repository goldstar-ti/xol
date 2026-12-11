import { describe, expect, it } from 'vitest';
import { BLANK_KEY, KEY_FIELDS } from '../src/schema/key.fields';

const OWN_CONTROLS = ['action', 'longPress', 'flick'];

describe('key fields', () => {
  it('gives every key field an editor', () => {
    const edited = new Set([...KEY_FIELDS.map(f => f.k), ...OWN_CONTROLS]);
    expect(Object.keys(BLANK_KEY).filter(k => !edited.has(k))).toEqual([]);
  });
  it('lists no field twice or one a key does not have', () => {
    const names = KEY_FIELDS.map(f => f.k);
    expect(new Set(names).size).toBe(names.length);
    expect(names.filter(k => !(k in BLANK_KEY))).toEqual([]);
  });
});
