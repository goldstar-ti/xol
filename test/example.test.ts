import { describe, expect, it } from 'vitest';
import { exampleOf, exampleText } from '../src/lib/example';
import { BLANK_KEY } from '../src/schema/key.fields';
import { MADE_UP_KEY } from '../src/ui/wizard/key/setupKey';

describe('example key', () => {
  it('copies only the blank key field names that are on the key', () => {
    const k = { ...MADE_UP_KEY, zzz: 'private', token: 'x' } as typeof MADE_UP_KEY;
    delete (k as Partial<typeof k>).shiftLabel;
    const out = exampleOf(k);
    expect(Object.keys(out)).toEqual(Object.keys(BLANK_KEY).filter(f => f in k));
    expect(out).not.toHaveProperty('zzz'); expect(out).not.toHaveProperty('token'); expect(out).not.toHaveProperty('shiftLabel');
  });
  it('writes JSON that reads back to the same key fields', () => {
    expect(JSON.parse(exampleText(MADE_UP_KEY))).toEqual(exampleOf(MADE_UP_KEY));
  });
});
