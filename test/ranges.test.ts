// file: test/ranges.test.ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ranges from '../src/schema/preview.ranges.json';

type Entry = { min: number | null; max: number | null; step: number; unit: string; def: number | null };
const table = ranges as Record<string, Entry>;
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8')) as { k: string; t: string }[];
const settings = new Map(read('src/schema/settings.catalog.json').map(e => [e.k, e.t]));
const theme = new Map(read('src/schema/theme.fields.json').map(e => [e.k, e.t]));
const display: Record<string, string> = {
  'key: label scale': 'key.labelScale', 'key: hint scale': 'key.hintScale', 'key: hint shift X (dp)': 'key.hintShiftXDp',
  'key: hint shift Y (dp)': 'key.hintShiftYDp', 'key: label shift Y': 'key.labelShiftY',
  'theme: key corner radius (dp)': 'keyCornerRadiusDp', 'theme: modifier key corner radius (dp)': 'modifierKeyCornerRadiusDp',
  'theme: action key corner radius (dp)': 'actionKeyCornerRadiusDp', 'theme: side pad scale': 'sidePadScale',
  'theme: side pad left scale': 'sidePadLeftScale', 'theme: side pad right scale': 'sidePadRightScale',
  'theme: popup floating height': 'popupFloatingHeightDp', 'popup height': 'popupHeightDp',
  'toolbar height': 'toolbarHeightDp', 'number row height': 'numberRowHeightDp', 'key height (dp)': 'keyHeightDp',
};
// The registry abbreviates these as "_y", "_width" and "_spacing" after a full key.
const shorthand = ['split_left_y', 'split_left_width', 'split_right_y', 'split_right_width', 'media_grid_spacing'];
const numeric = (t?: string) => t === 'int' || t === 'float';

function registryNames() {
  const spec = readFileSync('docs/design/workbench/SPEC.md', 'utf8');
  const names = new Set<string>(shorthand);
  for (const line of spec.split('\n').filter(l => l.startsWith('- Fields:')))
    for (const m of line.matchAll(/`([^`]+)`/g)) m[1].split(',').forEach(s => names.add(s.trim()));
  return [...names];
}

describe('preview ranges', () => {
  it('has an entry for every numeric registry field', () => {
    const missing = registryNames().map(n => display[n] ?? n.replace(/ \(theme\)$/, '')).filter(n =>
      (numeric(settings.get(n)) || numeric(theme.get(n)) || /^decals\[\]\.|^boardGradient\.angleDeg$/.test(n) && n !== 'boardGradient.colors'
        || n.startsWith('key.')) && n !== 'key.longPress[]' && n !== 'key.multitap[]' && !(n in table));
    expect(missing).toEqual([]);
  });

  it('keeps min <= def <= max wherever all three are numbers', () => {
    for (const [k, e] of Object.entries(table)) {
      if (e.min === null || e.max === null || e.def === null) continue;
      expect([k, e.min <= e.def, e.def <= e.max, e.min <= e.max]).toEqual([k, true, true, true]);
    }
  });

  it('uses only the known units and a positive step', () => {
    for (const [k, e] of Object.entries(table)) expect([k, ['dp', 'ms', 'x', '%', ''].includes(e.unit), e.step > 0]).toEqual([k, true, true]);
  });
});
