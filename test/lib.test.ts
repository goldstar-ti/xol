// file: test/lib.test.ts
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diff, parse, serialise } from '../src/lib/io';
import { argb, css, hex } from '../src/lib/colour';
import { place, dropAt, metrics } from '../src/lib/geom';
import { duplicate, even, move, patch, remove } from '../src/lib/ops';
import { useStore } from '../src/lib/store';

// Real exports live in fixtures/private (git-ignored). Public fixtures always run.
const files = ['fixtures/public', 'fixtures/private'].filter(existsSync).flatMap(d => readdirSync(d).filter(f => f.endsWith('.json')).map(f => `${d}/${f}`));
const same = (a: string, b: string) => {
  const A = JSON.parse(a), B = JSON.parse(b);
  for (const x of [A, B]) { const c = x.sections?.settings?.custom_layouts; if (c) c.value = JSON.parse(c.value); }
  expect(B).toEqual(A);
  expect(Object.keys(B.sections ?? B)).toEqual(Object.keys(A.sections ?? A));
};

describe('round trip', () => {
  it.each(files)('%s re-saves with no value changes', f => {
    const text = readFileSync(f, 'utf8'), doc = parse(text);
    expect(text).not.toMatch(/[:\[,]\s*-?\d{17,}[,\]}]/);          // no integers beyond JS precision
    same(text, serialise(doc, doc.kind));
  });
});

describe('editing', () => {
  const f = files.find(x => x.includes('wmconfig')) ?? files.find(x => x.includes('wmlayouts'))!;
  it('moves, resizes, undoes and diffs', () => {
    const s = useStore.getState; s().open(parse(readFileSync(f, 'utf8')), f);
    const L = () => s().doc!.layouts[0].layers.letters, labels = () => L().rows.map(r => r.map(k => k.label).join(''));
    const before = labels(); let sel: string[] = [];
    s().edit(d => { sel = move(d.layouts[0].layers.letters, ['0:0', '0:1'], 1, 2); });
    expect(sel).toEqual(['1:2', '1:3']);
    expect(labels()[0]).toBe(before[0].slice(2));
    expect(labels()[1]).toBe(before[1].slice(0, 2) + before[0].slice(0, 2) + before[1].slice(2));
    s().edit(d => { const l = d.layouts[0].layers.letters; patch(l, sel, { width: 2 }); even(l, ['1:0', '1:2']); duplicate(l, ['1:0']); remove(l, ['2:0']); });
    expect(L().rows[1][0].width).toBe(1.5);
    expect(diff(s().base, s().doc).length).toBeGreaterThan(0);
    s().undo(); s().undo();
    expect(labels()).toEqual(before);
    expect(diff(s().base, s().doc)).toEqual([]);
    s().redo(); expect(labels()[0]).toBe(before[0].slice(2));
  });
  it('renames a layout and undoes it', () => {
    const s = useStore.getState, id = s().doc!.layouts[0].id, old = s().doc!.layouts[0].name;
    s().edit(d => { d.layouts.find(l => l.id === id)!.name = 'Renamed test layout'; });
    expect(serialise(s().doc!, 'layouts', id)).toContain('Renamed test layout');
    s().undo();
    expect(serialise(s().doc!, 'layouts', id)).toContain(old);
    expect(serialise(s().doc!, 'layouts', id)).not.toContain('Renamed test layout');
  });
  it('lays out and hit-tests', () => {
    const l = useStore.getState().doc!.layouts[0].layers.letters;
    const { rects, H } = place(l, metrics({}, undefined, 412));
    expect(Math.max(...rects.map(k => k.x + k.w))).toBeLessThanOrEqual(412);
    expect(dropAt(rects, H, 0, 10)[1]).toBe(0);
    expect(dropAt(rects, H, 200, H + 20)[1]).toBe(0);
  });
  it('converts colours', () => {
    expect(hex(4279704615)).toBe('#171c27');
    expect(argb('#171c27')).toBe(4279704615);
    expect(css(4279704615)).toBe('rgb(23 28 39 / 1.000)');
  });
});
