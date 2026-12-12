import { readFileSync } from 'node:fs';
import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { metrics, spacing as spacingOf } from '../src/lib/geom';
import { clamp, range, read, reset, write } from '../src/lib/preview';
import type { Pref, Theme } from '../src/lib/types';
import { FIELDS as corners } from '../src/ui/widgets/Corners';
import { FIELDS as states } from '../src/ui/widgets/KeyStates';
import { FIELDS as numberRow } from '../src/ui/widgets/NumberRow';
import { FIELDS as spacing } from '../src/ui/widgets/Spacing';

const doc = (settings: Record<string, Pref> = {}) => ({ settings, theme: { keyCornerRadiusDp: null } as unknown as Theme });
const edit = (settings: Record<string, Pref>, fn: (d: ReturnType<typeof doc>) => void) => produce(doc(settings), fn);

describe('read', () => {
  it('tells your value from the default', () => {
    expect(read(doc({ board_corner_top: { type: 'int', value: 16 } }), 'board_corner_top')).toEqual({ value: 16, from: 'yours' });
    expect(read(doc(), 'key_gap_scale')).toEqual({ value: 1, from: 'default' });
    expect(read(doc(), 'number_row')).toEqual({ value: undefined, from: 'default' });
  });
  it('reads a theme field from the theme it is given', () => {
    const d = doc(), theme = { keyCornerRadiusDp: 6 } as unknown as Theme;
    expect(read(d, 'theme.keyCornerRadiusDp', { theme })).toEqual({ value: 6, from: 'yours' });
    expect(read(d, 'theme.keyCornerRadiusDp', { theme: d.theme })).toEqual({ value: undefined, from: 'default' });
  });
  it('reads a key field', () => { expect(read(doc(), 'key.labelScale', { key: { labelScale: 1.2 } })).toEqual({ value: 1.2, from: 'yours' }); });
});

describe('write', () => {
  it('keeps a settings value in its type and value shape, and clamps it', () => {
    expect(edit({}, d => write(d, 'board_corner_top', 99)).settings.board_corner_top).toEqual({ type: 'int', value: 40 });
    expect(edit({}, d => write(d, 'key_gap_row_scale', 1.104625)).settings.key_gap_row_scale).toEqual({ type: 'float', value: 1.104625 });
    expect(edit({}, d => write(d, 'key_gap_scale', -3)).settings.key_gap_scale.value).toBe(0);
    expect(edit({ board_corner_top: { type: 'long', value: 4 } }, d => write(d, 'board_corner_top', 12.6)).settings.board_corner_top).toEqual({ type: 'long', value: 13 });
  });
  it('writes a set and a flag', () => {
    expect(edit({}, d => write(d, 'board_corners', ['TOP_LEFT'])).settings.board_corners).toEqual({ type: 'stringSet', value: ['TOP_LEFT'] });
    expect(edit({}, d => write(d, 'number_row', false)).settings.number_row).toEqual({ type: 'boolean', value: false });
  });
  it('writes a theme field at its path, clamped', () => {
    expect(edit({}, d => write(d, 'theme.keyCornerRadiusDp', 90, { theme: d.theme })).theme.keyCornerRadiusDp).toBe(28);
    expect(edit({}, d => write(d, 'theme.sidePadScale', 0.5, { theme: d.theme })).theme.sidePadScale).toBe(0.3);
  });
  it('writes a key field and leaves an unranged value alone', () => {
    const key = { labelScale: 1 };
    produce(doc(), d => { write(d, 'key.labelScale', 1.5, { key }); });
    expect(key.labelScale).toBe(1.5);
    expect(clamp('number_row', true)).toBe(true);
  });
  it('treats null as a reset', () => { expect(edit({ number_row: { type: 'boolean', value: true } }, d => write(d, 'number_row', null)).settings).toEqual({}); });
});

describe('reset', () => {
  it('removes settings and empties theme fields', () => {
    const out = edit({ key_gap_scale: { type: 'float', value: 1 }, number_row: { type: 'boolean', value: true } }, d => {
      d.theme.sidePadScale = 0.1; reset(d, ['key_gap_scale', 'theme.sidePadScale'], { theme: d.theme });
    });
    expect(out.settings).toEqual({ number_row: { type: 'boolean', value: true } });
    expect(out.theme.sidePadScale).toBeNull();
  });
});

describe('spacing', () => {
  const set = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { type: 'float', value } as Pref]));
  it('takes a theme value before the setting, and the setting before the default', () => {
    expect(spacingOf({}, undefined)).toMatchObject({ gap: { value: 1, from: 'default' }, left: { value: 0, from: 'default' } });
    expect(spacingOf(set({ key_gap_scale: 1.5, side_pad_scale: 0.1 }), undefined)).toMatchObject({ gap: { value: 1.5, from: 'setting' }, left: { value: 0.1, from: 'setting' } });
    const t = { keyGapScale: 0.5, sidePadLeftScale: 0.02, sidePadRightScale: null } as unknown as Theme;
    expect(spacingOf(set({ key_gap_scale: 1.5, side_pad_scale: 0.1 }), t)).toMatchObject({ gap: { value: 0.5, from: 'theme' }, left: { value: 0.02, from: 'theme' }, right: { value: 0.1, from: 'setting' } });
  });
  it('is what the keyboard measures', () => {
    const s = set({ key_gap_scale: 1.5, side_pad_scale: 0.1 }), t = { keyGapScale: 0.5, sidePadLeftScale: 0.02 } as unknown as Theme, sp = spacingOf(s, t);
    expect(metrics(s, t, 500)).toMatchObject({ W: 500 * (1 - sp.left.value - sp.right.value), gap: 5 * sp.gap.value });
  });
  it('lets a number field step to 0.04 and 1.1', () => {
    for (const [f, v] of [['theme.sidePadScale', 0.04], ['key_gap_row_scale', 1.1]] as const) expect(Math.abs(v / range(f).step - Math.round(v / range(f).step))).toBeLessThan(1e-9);
  });
});

const spec = readFileSync('docs/design/workbench/SPEC.md', 'utf8').split(/\n(?=### )/);
const named = (title: string) => [...spec.find(s => new RegExp(`^### \\d+\\. ${title}\\n`).test(s))!.match(/^- Fields: (.*)$/m)![1].matchAll(/`([^`]+)`/g)].map(m => m[1]);
const flat = (s: string) => s.replace(/^theme: /, 'theme.').replace(/[^a-z.]/gi, '').toLowerCase();

describe('each card writes only the fields the spec lists', () => {
  it.each([['Corners', corners], ['Spacing', spacing], ['Number row', numberRow]] as const)('%s', (title, fields) => {
    expect(fields.map(flat).sort()).toEqual(named(title).map(flat).sort());
  });
  it('Key states', () => {
    expect(named('Key states').map(l => l.replace(/^theme: /, ''))).toEqual(['key, modifier, enter, pressed and popup background', 'the text colour of each', 'key and popup border colour']);
    expect([...states].sort()).toEqual(['theme.keyBackground', 'theme.modifierKeyBackground', 'theme.enterKeyBackground', 'theme.pressedKeyBackground', 'theme.popupBackground',
      'theme.keyText', 'theme.modifierKeyText', 'theme.enterKeyText', 'theme.pressedKeyText', 'theme.popupText', 'theme.keyBorderColor', 'theme.popupBorderColor'].sort());
  });
});
