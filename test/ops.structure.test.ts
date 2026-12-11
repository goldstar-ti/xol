import { describe, expect, it } from 'vitest';
import * as ops from '../src/lib/ops';
import type { Key, Layer, Layout } from '../src/lib/types';

const key = (label: string, width = 1) => ({ label, width, rowSpan: 1, action: { type: 'text' }, longPress: [], flick: {} }) as Key;
const layer = (): Layer => ({ numberRow: [key('1'), key('2')], rows: [[key('a'), key('b'), key('c')], [key('d'), key('e')]] }) as Layer;
const labels = (l: Layer, r: number) => (r < 0 ? l.numberRow! : l.rows[r]).map(k => k.label).join('');

const lo = (id = 'custom_1'): Layout => ({ id, name: 'Sample', langId: 'en', layers: { letters: layer(), symbols: layer() } }) as Layout;

describe('insertKey', () => {
  it('clones the left neighbour and clears its label, long press and flick', () => {
    const l = layer();
    l.rows[0][0].longPress = ['1'];
    l.rows[0][0].flick = { up: 'x' };
    l.rows[0][0].width = 2;
    expect(ops.insertKey(l, 0, 1)).toEqual(['0:1']);
    expect(l.rows[0]).toHaveLength(4);
    expect(l.rows[0][1]).toMatchObject({ label: null, longPress: [], flick: {}, width: 2 });
  });
  it('lays a template over the neighbour and keeps its other fields', () => {
    const l = layer();
    l.rows[0][0].repeatOnHold = true;
    ops.insertKey(l, 0, 0, { label: 'sp', width: 4, action: { type: 'space' } });
    expect(l.rows[0][0]).toMatchObject({ label: 'sp', width: 4, action: { type: 'space' }, repeatOnHold: true });
  });
  it('starts a new row from a blank key with all 40 fields', () => {
    const l = { numberRow: null, rows: [] } as unknown as Layer;
    expect(ops.insertKey(l, 0, 0)).toEqual(['0:0']);
    expect(Object.keys(l.rows[0][0])).toHaveLength(40);
  });
  it('clamps the index and handles the number row', () => {
    const l = layer();
    expect(ops.insertKey(l, 0, 99)).toEqual(['0:3']);
    expect(ops.insertKey(l, -1, 0)).toEqual(['-1:0']);
    expect(l.numberRow).toHaveLength(3);
  });
  it('inserts into a new row at rows.length', () => {
    const l = layer();
    expect(ops.insertKey(l, 2, 0)).toEqual(['2:0']);
    expect(l.rows).toHaveLength(3);
  });
});

describe('rows and number row', () => {
  it('addRow appends a row with one cleared key', () => {
    const l = layer();
    expect(ops.addRow(l)).toEqual(['2:0']);
    expect(l.rows[2]).toHaveLength(1);
    expect(l.rows[2][0].label).toBeNull();
  });
  it('swapRows swaps and ignores bad indexes', () => {
    const l = layer();
    ops.swapRows(l, 0, 1);
    expect(labels(l, 0)).toBe('de');
    ops.swapRows(l, 0, 5);
    ops.swapRows(l, 1, 1);
    expect(labels(l, 0)).toBe('de');
  });
  it('setNumberRow adds 1 to 0 and removes the row', () => {
    const l = { numberRow: null, rows: [[key('a')]] } as Layer;
    ops.setNumberRow(l, true);
    expect(l.numberRow!.map(k => k.label).join('')).toBe('1234567890');
    const first = l.numberRow![0];
    ops.setNumberRow(l, true);
    expect(l.numberRow![0]).toBe(first);
    ops.setNumberRow(l, false);
    expect(l.numberRow).toBeNull();
  });
  it('setNumberRow works on a layer with no keys', () => {
    const l = { numberRow: null, rows: [] } as unknown as Layer;
    ops.setNumberRow(l, true);
    expect(l.numberRow).toHaveLength(10);
  });
});

describe('layouts and layers', () => {
  it('only custom layouts are editable', () => {
    expect(ops.editable(lo())).toBe(true);
    expect(ops.editable(lo('asset_qwerty'))).toBe(false);
    expect(ops.editable(lo('builtin_en'))).toBe(false);
  });
  it('cloneLayout copies deeply under a new id and name', () => {
    const a = lo('asset_x'), b = ops.cloneLayout(a, 'custom_2', 'Copy');
    expect([b.id, b.name]).toEqual(['custom_2', 'Copy']);
    expect(b.layers.letters).not.toBe(a.layers.letters);
    expect(a.id).toBe('asset_x');
  });
  it('emptyLayout keeps the shell and holds one empty row', () => {
    const b = ops.emptyLayout(lo(), 'custom_3', 'Empty');
    expect(b).toMatchObject({ id: 'custom_3', langId: 'en' });
    expect(Object.keys(b.layers)).toEqual(['letters']);
    expect(b.layers.letters.rows).toHaveLength(1);
    expect(b.layers.letters.numberRow).toBeNull();
    expect(ops.emptyLayout(undefined, 'custom_4', 'N').layers.letters.rows[0]).toHaveLength(1);
  });
  it('copyLayer copies a layer and refuses missing sources, blank and taken names', () => {
    const a = lo();
    expect(ops.copyLayer(a, 'letters', 'extra')).toBe(true);
    expect(a.layers.extra).not.toBe(a.layers.letters);
    expect(ops.copyLayer(a, 'nope', 'x')).toBe(false);
    expect(ops.copyLayer(a, 'letters', '')).toBe(false);
    expect(ops.copyLayer(a, 'letters', 'symbols')).toBe(false);
  });
  it('removeLayer deletes a layer but never letters', () => {
    const a = lo();
    expect(ops.removeLayer(a, 'symbols')).toBe(true);
    expect(ops.removeLayer(a, 'symbols')).toBe(false);
    expect(ops.removeLayer(a, 'letters')).toBe(false);
    expect(Object.keys(a.layers)).toEqual(['letters']);
  });
});

describe('move, remove, duplicate, copyTo', () => {
  it('moves a key within a row, allowing for its removal', () => {
    const l = layer();
    expect(ops.move(l, ['0:0'], 0, 3)).toEqual(['0:2']);
    expect(labels(l, 0)).toBe('bca');
  });
  it('moves keys to a new row at rows.length', () => {
    const l = layer();
    expect(ops.move(l, ['0:0'], 2, 0)).toEqual(['2:0']);
    expect(labels(l, 2)).toBe('a');
  });
  it('drops rows left empty', () => {
    const l = layer();
    ops.move(l, ['1:0', '1:1'], 0, 0);
    expect(l.rows).toHaveLength(1);
  });
  it('remove deletes keys and empties the number row to null', () => {
    const l = layer();
    ops.remove(l, ['-1:0', '-1:1', '0:1']);
    expect(l.numberRow).toBeNull();
    expect(labels(l, 0)).toBe('ac');
  });
  it('duplicate puts a copy after each key', () => {
    const l = layer();
    ops.duplicate(l, ['0:0', '0:2']);
    expect(labels(l, 0)).toBe('aabcc');
  });
  it('copyTo adds the keys as a new bottom row of another layer', () => {
    const a = layer(), b = layer();
    ops.copyTo(a, ['0:0', '0:1'], b);
    expect(labels(b, 2)).toBe('ab');
    expect(b.rows[2][0]).not.toBe(a.rows[0][0]);
  });
});
