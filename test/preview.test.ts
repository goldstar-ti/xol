import { readFileSync } from 'node:fs';
import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { metrics, spacing as spacingOf } from '../src/lib/geom';
import { clamp, range, read, reset, write } from '../src/lib/preview';
import type { Pref, Theme } from '../src/lib/types';
import { REGISTRY } from '../src/ui/registry';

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
// `split_left_x, _y, _width` lists three fields: a name that starts with an underscore borrows the first name up to its last word.
const expand = (g: string) => /^(theme|key): /.test(g) ? [g] : g.split(', ').map((x, _, all) => x.startsWith('_') ? all[0].replace(/_[^_]*$/, '') + x : x);
const SPEC: Record<string, string[]> = {
  corners: ['Corners'], spacing: ['Spacing'], 'number-row': ['Number row'], timing: ['Timing', 'More timing lanes'], placement: ['Keyboard placement', 'More placement'],
  'key-popup': ['Key popup'], toolbar: ['Toolbar'], distances: ['Flick and swipe distances'], 'cursor-control': ['Cursor on the space bar'], 'panel-heights': ['Panel heights'],
  'glide-typing': ['Glide typing'], trackpad: ['Trackpad'], 'sound-and-haptics': ['Key sound and haptics'], handwriting: ['Handwriting pen'], 'voice-input': ['Voice input'],
  'auto-theme': ['Auto theme'], gradient: ['Gradient'], decals: ['Decals'], 'background-image': ['Background image'],
  'key-press-effect': ['Key press effect'], fonts: ['Fonts'], 'borders-and-elevation': ['Borders and elevation'], 'shades-and-tints': ['Shades and tints'], 'look-switches': ['Look switches'],
  'floating-button': ['Floating button'], 'emoji-panel': ['Emoji panel'], 'suggestion-bar': ['Suggestion bar'], grids: ['Grids'],
};
// These cards write a theme field; the spec names the parts of an object (`boardGradient.angleDeg`, `decals[].x`) and the card writes the object.
const THEME_CARDS = new Set(['gradient', 'decals', 'background-image']);
// These cards write only theme fields, which the spec names without a prefix; elsewhere the spec marks a theme field with "(theme)".
const ALL_THEME = new Set(['key-press-effect', 'borders-and-elevation']);
const wanted = (id: string, titles: string[]) => {
  const all = titles.flatMap(t => named(t).flatMap(expand));
  return THEME_CARDS.has(id) ? [...new Set(all.map(f => `theme.${f.replace(/(\[\])?\..*$/, '')}`))] : all.map(f => ALL_THEME.has(id) ? `theme.${f}` : f.replace(/^(\w+) \(theme\)$/, 'theme.$1'));
};
const withFields = REGISTRY.filter(e => e.fields && e.id !== 'key-states');

describe('each card writes only the fields the spec lists', () => {
  it('knows the spec entry of every card that has fields', () => { expect(withFields.map(e => e.id).filter(id => !SPEC[id])).toEqual([]); });
  it.each(withFields.map(e => [e.id, e.fields!] as const))('%s', (id, fields) => {
    expect(fields.map(flat).sort()).toEqual(wanted(id, SPEC[id] ?? []).map(flat).sort());
  });
  it('has a numeric range for every field a layout card writes', () => {
    for (const e of withFields) for (const f of e.fields!) if (!f.startsWith('theme.') && !f.startsWith('board_') && !/^number_row/.test(f) && f !== 'key_gap_scale' && f !== 'handwriting_pen_color' && !/^(auto_theme_(enabled|light_id|dark_id)|suggestion_(primary|new_word)_color)$/.test(f) && !/^(font_axes|key_font_id|hint_corner|color_vision_filter|high_contrast_keys|incognito_tint)$/.test(f)) expect(range(f), f).toBeDefined();
  });
  it('Key states', () => {
    const states = REGISTRY.find(e => e.id === 'key-states')!.fields!;
    expect(named('Key states').map(l => l.replace(/^theme: /, ''))).toEqual(['key, modifier, enter, pressed and popup background', 'the text colour of each', 'key and popup border colour']);
    expect([...states].sort()).toEqual(['theme.keyBackground', 'theme.modifierKeyBackground', 'theme.enterKeyBackground', 'theme.pressedKeyBackground', 'theme.popupBackground',
      'theme.keyText', 'theme.modifierKeyText', 'theme.enterKeyText', 'theme.pressedKeyText', 'theme.popupText', 'theme.keyBorderColor', 'theme.popupBorderColor'].sort());
  });
});
