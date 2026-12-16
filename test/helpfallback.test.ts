import { describe, expect, it } from 'vitest';
import { buildFallback } from '../src/lib/helpfallback';
import { fieldOf, helpId } from '../src/lib/help';

const map = { cls: 'yours', title: 'Learn where my taps land', res: 'typing_adapt_taps_title', route: 'typing/corrections', path: ['Typing', 'Corrections'], since: '0.5.3', manual: 'page:typing/corrections#taps' };
const row = { name: 'typing_adapt_taps_title', description: 'Learn where my taps land', help: 'The keyboard nudges each key toward where you press.' };

describe('buildFallback', () => {
  it('fills a setting from the map and the matching row', () => {
    const e = buildFallback('setting:adapt_to_taps', map, row);
    expect(e).toMatchObject({ id: 'setting:adapt_to_taps', title: 'Learn where my taps land', kind: 'setting', route: 'typing/corrections', since: '0.5.3', path: ['Typing', 'Corrections'], confirmed: true, status: 'draft',
      manual: [{ page: 'typing/corrections', anchor: 'taps' }], technical: 'The keyboard nudges each key toward where you press.', basis: "The app's own description; no help has been written for this setting yet." });
    expect(e.summary).toContain('Learn where my taps land.');
  });
  it('leaves technical empty when the row has no long help', () => expect(buildFallback('setting:a', map, { name: 'n', description: 'D' }).technical).toBe(''));
  it('says an internal setting is internal', () => expect(buildFallback('setting:a', { ...map, cls: 'internal' }, row).summary).toMatch(/writes this setting itself/));
  it('never shows a value for a credential', () => {
    const e = buildFallback('setting:token', { ...map, cls: 'credential' }, { name: 'n', description: 'Your token', help: '' });
    expect(e.summary).toMatch(/credential/);
    expect(JSON.stringify(e)).not.toMatch(/sk-/);
  });
  it('builds a setting with no map entry from its key', () => expect(buildFallback('setting:key_text')).toMatchObject({ title: 'Key text', route: null, since: null, manual: [] }));
  it('titles a theme, key or action id by the label rule and says no help exists', () => {
    for (const [id, kind] of [['theme:key_text', 'theme'], ['key:labelScale', 'key'], ['action:text', 'action']] as const) {
      const e = buildFallback(id);
      expect(e.kind).toBe(kind);
      expect(e.summary).toMatch(/No help has been written/);
    }
    expect(buildFallback('key:labelScale').title).toBe('Label Scale');
  });
});

describe('helpId', () => {
  it('is the inverse of fieldOf for all three kinds', () => {
    for (const f of ['theme.keyText', 'key.labelScale', 'adapt_to_taps']) expect(fieldOf(helpId(f))).toBe(f);
    expect([helpId('theme.x'), helpId('key.x'), helpId('x')]).toEqual(['theme:x', 'key:x', 'setting:x']);
  });
});

describe('map access', () => {
  it('finds a stored key and lists the internal ones', async () => {
    const { mapEntry, classes } = await import('../src/lib/helpfallback');
    expect((await mapEntry('adapt_to_taps'))?.title).toBeTruthy();
    expect(await mapEntry('no_such_key')).toBeUndefined();
    const internal = await classes();
    expect(internal.size).toBe(46);
    expect(internal.has('advanced_open')).toBe(true);
  });
});

describe('buildFallback for a card', () => {
  const card = { id: 'timing', title: 'Timing', advice: 'Drag a lime dot to set a delay.', fields: [{ f: 'long_press_delay', title: 'Long press delay' }, { f: 'key_debounce_ms', title: 'Key debounce' }] };
  it('builds a card entry from its title, advice line and field titles', () => {
    const e = buildFallback('card:timing', undefined, undefined, card);
    expect(e).toMatchObject({ id: 'card:timing', title: 'Timing', kind: 'card', tryIt: '', route: null, status: 'draft', confirmed: true });
    expect(e.summary).toBe('Drag a lime dot to set a delay. It sets Long press delay, Key debounce. No full help has been written for this card yet.');
  });
  it('still says no help exists for a card the list does not know', () => expect(buildFallback('card:nope')).toMatchObject({ kind: 'card', title: 'Nope', summary: 'No full help has been written for this card yet.' }));
  it('never takes a card id for a stored field name', () => expect(fieldOf('card:timing')).toBe('card:timing'));
});
