import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GROUPS } from '../src/ui/Rail';
import { cards, REGISTRY } from '../src/ui/registry';
import { parse } from '../src/lib/io';

const IDS = ['layouts', 'rows', 'keyboard', 'selected-keys', 'theme-preview', 'theme-panel', 'settings', 'outline', 'widgets', 'your-data'];
const config = parse(JSON.stringify({ format: 'wmkeyboard-config', version: 1, appVersion: 1, sections: { settings: { custom_layouts: { type: 'string', value: '[]' } }, themes: [] } }));
const theme = parse(JSON.stringify({ id: 't', name: 'T', keyBackground: 1, keyOverrides: {}, assets: {} }));

describe('card registry', () => {
  it('lists every card once', () => {
    const ids = REGISTRY.map(e => e.id);
    for (const id of IDS) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('puts each card in a known group', () => { for (const e of REGISTRY) expect(GROUPS).toContain(e.group); });
  it('shows the rows and settings cards only for a config', () => {
    const on = (d: typeof config) => REGISTRY.filter(e => e.when(d)).map(e => e.id);
    expect(on(config)).toEqual(expect.arrayContaining(['rows', 'settings', 'outline']));
    expect(on(theme)).not.toContain('settings');
    expect(on(theme)).not.toContain('rows');
  });
  it('names only registered cards in reveal, show, hide and pin calls', () => {
    const ids = new Set(REGISTRY.map(e => e.id)), named = readdirSync('src', { recursive: true }).map(String).filter(f => /\.tsx?$/.test(f))
      .flatMap(f => [...readFileSync(`src/${f}`, 'utf8').matchAll(/\b(?:reveal|show|hide|pin)\('([^']+)'/g)].map(m => `${f}: ${m[1]}`));
    expect(named.filter(n => !ids.has(n.split(': ')[1]))).toEqual([]);
  });
  it('registers every widget module that exports FIELDS, with those fields', async () => {
    const found: [string, string[]][] = [];
    for (const f of readdirSync('src/ui/widgets').filter(n => n.endsWith('.tsx')).map(n => n.slice(0, -4))) {
      const m = await import(`../src/ui/widgets/${f}.tsx`);
      if (m.FIELDS) found.push([f, m.FIELDS]);
    }
    expect(found.length).toBeGreaterThan(9);
    expect(found.filter(([, fields]) => !REGISTRY.some(e => e.fields === fields)).map(([f]) => f)).toEqual([]);
  });
  it('gives a reset button to every card with fields and to no other', () => {
    const shown = cards({ doc: config } as never) as { key: string; props: { actions?: unknown } }[];
    expect(shown.length).toBeGreaterThan(5);
    for (const el of shown) expect(!!el.props.actions, el.key).toBe(!!REGISTRY.find(e => e.id === el.key)!.fields);
  });
  it('has a Manual card in Panels, hidden until g or the Help group asks for it', () => {
    const m = REGISTRY.find(e => e.id === 'manual')!;
    expect(m).toMatchObject({ title: 'Manual', group: 'Panels', shown: false, w: 900, h: 700 });
    expect(m.when(config) && m.when(theme)).toBe(true);
  });
});
