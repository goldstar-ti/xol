import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_FIELDS, MAX_PAGE, run, TOOLS, type Ctx, type Data } from '../src/lib/asktools';
import { sectionOf } from '../src/lib/help';
import { buildFallback } from '../src/lib/helpfallback';
import { parse } from '../src/lib/io';
import { loadFields, WITHHELD } from '../src/lib/redact';
import { index, search } from '../src/lib/search';

const mini = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
const ix = index([
  { path: 'typing/gestures', anchor: 'glide', title: 'Gestures', heading: 'Glide typing', text: 'Glide typing follows your finger across the keys and picks the word.' },
  { path: 'themes/colours', anchor: '', title: 'Colours', heading: '', text: 'Pick a colour for the keys.' },
]);
const long = 'word '.repeat(5000);
const pages: Record<string, any> = {
  'typing/gestures': { title: 'Gestures', body: [{ t: 'h', d: 2, id: 'glide', c: ['Glide typing'] }, { t: 'p', c: ['Swipe across the ', { t: 'keycap', text: 'Shift' }, ' key.'] }, { t: 'h', d: 2, id: 'other', c: ['Other'] }, { t: 'p', c: ['Not this.'] }] },
  long: { title: 'Long', body: [{ t: 'p', c: [long] }] },
};
const ctx = (over: Partial<Ctx> = {}): Ctx => { const doc = mini(); return { doc, themeId: doc.themes[0].id, personal: false, sections: [{ name: 'statistics', value: { totalChars: 0, my_token: 'abc' } }], ...over }; };
const data = (c: Ctx = ctx()): Data => ({ search: async q => search(ix, q, 8), page: async p => pages[p], section: sectionOf, entry: async id => buildFallback(id), fields: loadFields, ctx: () => c });
const ok = async (name: string, input: unknown, d = data()) => run(name, input, d);

describe('ask tools', () => {
  it('declares seven tools with a schema each', () => {
    expect(TOOLS.map(t => t.name)).toEqual(['search_manual', 'read_manual', 'read_help', 'list_fields', 'read_values', 'show_me', 'propose_changes']);
    for (const t of TOOLS) expect(t.input_schema.required.length).toBe(1);
  });
  it('searches the manual and returns path, anchor, heading and a snippet', async () => {
    const hits = JSON.parse(await ok('search_manual', { query: 'glide' }));
    expect(hits[0]).toMatchObject({ path: 'typing/gestures', anchor: 'glide', heading: 'Glide typing' });
    expect(hits[0].snippet).toContain('Glide');
  });
  it('reads a page, or one section, as plain text', async () => {
    const section = await ok('read_manual', { path: 'typing/gestures', anchor: 'glide' });
    expect(section).toBe('## Glide typing\n\nSwipe across the Shift key.');
    expect(await ok('read_manual', { path: 'typing/gestures' })).toContain('Not this.');
  });
  it('cuts a long page with a note, and reports an unknown page', async () => {
    const t = await ok('read_manual', { path: 'long' });
    expect(t.length).toBeLessThan(MAX_PAGE + 200);
    expect(t).toContain('[Cut here');
    await expect(ok('read_manual', { path: 'nope' })).rejects.toThrow(/no manual page/);
  });
  it('reads a help entry, or its fallback', async () => {
    expect(JSON.parse(await ok('read_help', { id: 'setting:haptic_style' }))).toMatchObject({ id: 'setting:haptic_style', kind: 'setting' });
  });
  it('lists fields by words, marking a credential', async () => {
    const r = JSON.parse(await ok('list_fields', { query: 'anthropic key' }));
    expect(r.fields.find((f: any) => f.name === 'ai_anthropic_key')?.note).toMatch(/never readable/);
  });
  it('reads values from the open file, with the default marked', async () => {
    const r = JSON.parse(await ok('read_values', { fields: ['key_gap_scale', 'theme.name', 'ai_anthropic_key', 'board_corners'] }));
    expect(r.key_gap_scale).toEqual({ value: 1, from: 'yours' });
    expect(r['theme.name'].from).toBe('yours');
    expect(r.ai_anthropic_key).toBe(WITHHELD);
  });
  it('withholds a setting that the key bridge does not list', async () => {
    const r = JSON.parse(await ok('read_values', { fields: ['key_gap_scale', 'not_in_the_map_at_all'] }));
    expect(r.not_in_the_map_at_all).toBe(WITHHELD);
    expect(r.key_gap_scale.value).toBe(1);
  });
  it('reads at most 200 fields a call, and says so when no file is open', async () => {
    const r = JSON.parse(await ok('read_values', { fields: Array.from({ length: 300 }, (_, i) => `f${i}`) }));
    expect(Object.keys(r).length).toBe(MAX_FIELDS);
    expect(await ok('read_values', { fields: ['x'] }, data(ctx({ doc: null })))).toMatch(/No file is open/);
  });
  it('shows a personal section only while the switch is on, with its secrets withheld', async () => {
    expect(JSON.parse(await ok('read_values', { fields: ['personal:statistics'] }))['personal:statistics']).toBe(WITHHELD);
    const on = JSON.parse(await ok('read_values', { fields: ['personal:statistics'] }, data(ctx({ personal: true }))))['personal:statistics'];
    expect(on).toContain('totalChars');
    expect(on).not.toContain('abc');
  });
  it('rejects a bad input and an unknown tool', async () => {
    await expect(ok('search_manual', {})).rejects.toThrow(/must be some text/);
    await expect(ok('read_values', { fields: 'x' })).rejects.toThrow(/list of field names/);
    await expect(ok('nope', {})).rejects.toThrow(/no tool called/);
  });
});
