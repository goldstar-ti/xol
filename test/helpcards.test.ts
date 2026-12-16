import { describe, expect, it } from 'vitest';
import { ADVICE } from '../src/lib/advice';
import { label } from '../src/ui/Field';
import { REGISTRY } from '../src/ui/registry';
import map from '../src/schema/help.map.json';

// A field's title is its help.map.json title, else the label rule the app uses for a field with no title.
const titles = map as unknown as Record<string, { title?: string }>;
const titleOf = (f: string) => titles[f]?.title ?? label(f.replace(/^(theme|key)\./, ''));

const cardList = () => REGISTRY.filter(e => ADVICE[e.id]).map(e => ({ id: e.id, title: e.title, advice: ADVICE[e.id], fields: (e.fields ?? []).map(f => ({ f, title: titleOf(f) })) }));

describe('help.cards.json', () => {
  it('lists every card with an advice line, kept true by this snapshot (rewrite: npx vitest run -u test/helpcards.test.ts)', async () => {
    expect(cardList()).toHaveLength(Object.keys(ADVICE).length);
    await expect(`${JSON.stringify(cardList(), null, 1)}\n`).toMatchFileSnapshot('../src/schema/help.cards.json');
  });
});
