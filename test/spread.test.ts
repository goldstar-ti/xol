import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { changedFields, copyFields, spread } from '../src/lib/spread';

const doc = () => parse(readFileSync('fixtures/public/mini.wmconfig.json', 'utf8'));
const layout = () => doc().layouts[0];
const label = (l: ReturnType<typeof layout>, layer: string, a: string) => { const [r, i] = a.split(':').map(Number); return l.layers[layer].rows[r][i].label; };

describe('spread', () => {
  it('reaches this key only', () => {
    expect(spread(layout(), 'letters', '0:0', 'one')).toEqual([{ layer: 'letters', a: '0:0' }]);
  });
  it('reaches every key with the same label in the layer', () => {
    const l = layout(), hits = spread(l, 'letters', '0:0', 'label');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every(h => h.layer === 'letters' && label(l, h.layer, h.a) === 'q')).toBe(true);
  });
  it('reaches the same key in every layer', () => {
    const l = layout(); l.layers.symbols.rows[0][0].label = 'q';
    const hits = spread(l, 'letters', '0:0', 'layers');
    expect(hits.map(h => h.layer)).toEqual(['letters', 'symbols']);
  });
  it('matches against the layout as the run started, not the renamed key', () => {
    const start = layout(), l = structuredClone(start);
    l.layers.letters.rows[0][0].label = 'zzz';
    expect(spread(l, 'letters', '0:0', 'label', [], start).length).toBe(spread(start, 'letters', '0:0', 'label').length);
    expect(spread(l, 'letters', '0:0', 'label').map(h => h.a)).toEqual(['0:0']);
  });
  it('adds the keys that were picked, once, and drops addresses that are not on the layer', () => {
    const hits = spread(layout(), 'letters', '0:0', 'pick', ['0:1', '0:1', '0:0', '9:9']);
    expect(hits.map(h => h.a)).toEqual(['0:0', '0:1']);
  });
  it('matches a key with no label by its action type', () => {
    const l = layout(), row = l.layers.letters.rows[2];
    row[0].label = null; row[0].action = { type: 'shift' }; row[1].label = null; row[1].action = { type: 'shift' }; row[2].label = null; row[2].action = { type: 'delete' };
    expect(spread(l, 'letters', '2:0', 'label').map(h => h.a)).toEqual(['2:0', '2:1']);
  });
  it('returns nothing for a key that is not there', () => {
    expect(spread(layout(), 'letters', '9:9', 'label')).toEqual([]);
    expect(spread(layout(), 'nope', '0:0', 'one')).toEqual([]);
  });
  it('copies only the changed fields', () => {
    const l = layout(), was = structuredClone(l.layers.letters.rows[0][0]), now = { ...was, label: 'Z', shiftLabel: 'ZZ' }, other = l.layers.letters.rows[0][1];
    const fields = changedFields(was, now), keep = { ...other };
    expect(fields.sort()).toEqual(['label', 'shiftLabel']);
    copyFields(other, now, fields);
    expect(other).toEqual({ ...keep, label: 'Z', shiftLabel: 'ZZ' });
  });
});
