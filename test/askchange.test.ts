import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { apply, check, offersOf, type Change } from '../src/lib/askchange';
import { run, type Ctx, type Data } from '../src/lib/asktools';
import { parse } from '../src/lib/io';
import { read } from '../src/lib/preview';
import { loadFields } from '../src/lib/redact';
import { useStore } from '../src/lib/store';
import type { Doc } from '../src/lib/types';

const c = (field: string, value: unknown): Change => ({ field, value, why: 'because' });
const HAS = new Set(['ai_anthropic_key']);
const doc = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
beforeEach(() => useStore.getState().open(doc(), 'mini'));

describe('check', () => {
  const d = doc();
  it('accepts a value of the right type inside the range', () => expect(check(c('long_press_delay', 500), d)).toBeNull());
  it('refuses a value outside the range', () => expect(check(c('long_press_delay', 99999), d)).toMatch(/100 to 3000/));
  it('refuses the wrong type', () => expect(check(c('long_press_delay', 'slow'), d)).toMatch(/whole number/));
  it('refuses an unknown field', () => expect(check(c('no_such_field', 1), d)).toBe('There is no such field.'));
  it('refuses a secret field', () => expect(check(c('some_api_key', 'x'), d)).toMatch(/secret/));
  it('refuses a credential from the map', async () => {
    const creds = new Set(Object.entries(await loadFields()).filter(([, v]) => v.cls === 'credential').map(([k]) => k));
    expect(creds.size).toBeGreaterThan(0);
    expect(check(c([...creds][0], 'x'), d, { creds })).toMatch(/secret/);
  });
  it('refuses a personal section', () => expect(check(c('personal:statistics', 1), d)).toMatch(/Personal/));
  it('refuses a value the phone would round', () => expect(check(c('long_press_delay', 500.5), d)).toMatch(/phone takes/));
});

describe('check refuses non-settings and unsafe theme fields', () => {
  const d = doc();
  it.each(['boardGradient.angleDeg', 'decals[].x', 'theme.decals[].x', 'theme.boardGradient.angleDeg'])('refuses the path %s', f => expect(check(c(f, 1), d, { themeId: '' })).toBe('There is no such field.'));
  it.each(['name', 'backgroundImage', 'backgroundImageLandscape', 'fontId', 'soundCustomId', 'ruleSheet'])('refuses theme.%s', k => expect(check(c(`theme.${k}`, 'x'), d)).toBe('There is no such field.'));
  it('refuses a theme field ending in Base64', () => expect(check(c('theme.logoBase64', 'x'), d)).toBe('There is no such field.'));
  it('still accepts a listed theme field', () => expect(check(c('theme.keyCornerRadiusDp', 8), d)).toBeNull());
});

describe('apply', () => {
  it('writes only the rows it is given, in one undo step', () => {
    const s = useStore.getState(), before = s.past.length;
    s.edit(x => { apply(x, [c('long_press_delay', 500)], { creds: HAS }); });
    expect(read(useStore.getState().doc!, 'long_press_delay').value).toBe(500);
    expect(useStore.getState().past.length).toBe(before + 1);
    useStore.getState().undo();
    expect(read(useStore.getState().doc!, 'long_press_delay').from).toBe(read(doc(), 'long_press_delay').from);
  });
  it('writes nothing while the credential set is empty', () => {
    const d = doc();
    expect(apply(d, [c('long_press_delay', 700)])).toBe(0);
    expect(apply(d, [c('long_press_delay', 700)], { creds: new Set() })).toBe(0);
    expect(read(d, 'long_press_delay')).toEqual(read(doc(), 'long_press_delay'));
  });
  it('does not write a refused row', () => {
    const d = doc();
    expect(apply(d, [c('long_press_delay', 99999), c('no_such_field', 1), c('long_press_delay', 700)], { creds: HAS })).toBe(1);
    expect(read(d, 'long_press_delay').value).toBe(700);
    const e = doc();
    expect(apply(e, [c('long_press_delay', 99999)], { creds: HAS })).toBe(0);
    expect(read(e, 'long_press_delay')).toEqual(read(doc(), 'long_press_delay'));
  });
});

describe('tools and offers', () => {
  const ctx = (): Ctx => ({ doc: doc() as Doc, themeId: '', personal: false, sections: [] });
  const data = { fields: loadFields, ctx } as unknown as Data;
  it('propose_changes only lists and show_me only offers', async () => {
    const d = ctx();
    expect(await run('propose_changes', { changes: [c('long_press_delay', 1)] }, { ...data, ctx: () => d })).toBe('Listed 1 change for the person to review.');
    expect(await run('show_me', { field: 'long_press_delay' }, data)).toBe('Offered Show me for Press and hold delay.');
    await expect(run('show_me', { field: 'nope' }, data)).rejects.toThrow(/no such field/);
    await expect(run('propose_changes', { changes: [] }, data)).rejects.toThrow(/at least one/);
  });
  it('reads each turn\'s offers from the saved tool calls', () => {
    const t = (id: string, name: string, input: unknown) => ({ role: 'assistant' as const, content: [{ type: 'tool_use', id, name, input }] });
    const o = offersOf([{ role: 'user', content: 'q1' }, t('a', 'show_me', { field: 'long_press_delay' }), { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'a', content: 'ok' }] },
      { role: 'user', content: 'q2' }, t('b', 'propose_changes', { changes: [{ field: 'x', value: 1, why: 'y' }, 5] })]);
    expect(o).toEqual([[{ kind: 'show', id: 'a', field: 'long_press_delay' }], [{ kind: 'propose', id: 'b', changes: [{ field: 'x', value: 1, why: 'y' }] }]]);
  });
});
