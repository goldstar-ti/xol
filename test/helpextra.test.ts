import { describe, expect, it } from 'vitest';
import { cmpVersion, currentLine, marks, openLink, scaleText, sinceMark, STATUS_MARK, version } from '../src/lib/helpextra';
import type { Entry } from '../src/lib/helptypes';

const base: Entry = { id: 'setting:x', title: 'X', kind: 'setting', summary: 'S', tryIt: 'T', technical: '', path: [], route: null, since: null, depends: [], affects: [], manual: [], shots: [], status: 'draft', confirmed: true, basis: '', sourceHash: 'h' };

describe('version', () => {
  it('reads the leading dotted numbers and ignores a suffix', () => {
    expect(version('0.6.8-debug')).toEqual([0, 6, 8]);
    expect(version('1.4')).toEqual([1, 4]);
    expect(version('debug')).toBeUndefined();
    expect(version(undefined)).toBeUndefined();
  });
  it('compares with a missing part counting as 0', () => {
    expect(cmpVersion([0, 6, 8], [0, 6, 9])).toBe(-1);
    expect(cmpVersion([1, 4], [1, 3, 9])).toBe(1);
    expect(cmpVersion([1, 4], [1, 4, 0])).toBe(0);
    expect(cmpVersion([0, 10], [0, 9])).toBe(1);
  });
});

describe('sinceMark', () => {
  it('is nothing without a since', () => expect(sinceMark(null, '0.6.8')).toBeUndefined());
  it('says when it was added when there is no backup', () => expect(sinceMark('0.6.9')).toEqual({ text: 'Added in 0.6.9.', older: false }));
  it('compares with the backup, older both ways', () => {
    expect(sinceMark('0.6.9', '0.6.8')).toEqual({ text: 'Added in 0.6.9; your backup is from 0.6.8.', older: true });
    expect(sinceMark('0.6.9', '0.7.0')).toMatchObject({ older: false });
    expect(sinceMark('0.6.9', '0.6.9-debug')).toMatchObject({ older: false });
  });
});

describe('openLink', () => {
  it('holds the route alone, or with setting and since', () => {
    expect(openLink('typing/corrections')).toBe('https://wmkeyboard.pages.dev/open/?route=typing%2Fcorrections');
    expect(openLink('a/b', 'x_title', '0.5.3')).toBe('https://wmkeyboard.pages.dev/open/?route=a%2Fb&setting=x_title&since=0.5.3');
    expect(openLink('a', undefined, '1.0')).toBe('https://wmkeyboard.pages.dev/open/?route=a&since=1.0');
  });
  it('encodes characters that need it', () => expect(openLink('a b', 'x&y=z')).toBe('https://wmkeyboard.pages.dev/open/?route=a%20b&setting=x%26y%3Dz'));
});

describe('marks', () => {
  const r = { min: 0, max: 80, def: 20, unit: 'dp' };
  it('gives fractions, clamped to the ends', () => {
    expect(marks(r, 40)).toEqual({ def: 0.25, at: 0.5 });
    expect(marks(r, -5)).toEqual({ def: 0.25, at: 0 });
    expect(marks(r, 200)).toEqual({ def: 0.25, at: 1 });
  });
  it('leaves out a missing default or value', () => {
    expect(marks({ ...r, def: null }, 40)).toEqual({ def: undefined, at: 0.5 });
    expect(marks(r, undefined)).toEqual({ def: 0.25, at: undefined });
  });
  it('is nothing for an unbounded range', () => {
    expect(marks({ min: 0, max: null, def: 1 }, 1)).toBeUndefined();
    expect(marks(undefined, 1)).toBeUndefined();
  });
  it('words the scale', () => {
    expect(scaleText(r)).toBe('From 0 to 80 dp, default 20');
    expect(scaleText({ min: 1, max: 2, def: null })).toBe('From 1 to 2');
  });
});

describe('currentLine', () => {
  it('picks On or Off for a toggle', () => {
    const e = { ...base, onOff: { on: 'a', off: 'b' } };
    expect([currentLine(e, true), currentLine(e, false), currentLine(e, undefined)]).toEqual(['On', 'Off', undefined]);
  });
  it('picks the option or the value that equals the value as text', () => {
    expect(currentLine({ ...base, options: [{ name: 'Dark', meaning: '' }] }, 'Dark')).toBe('Dark');
    expect(currentLine({ ...base, values: [{ value: '0', meaning: '' }, { value: '20 and above', meaning: '' }] }, 0)).toBe('0');
    expect(currentLine({ ...base, values: [{ value: '0', meaning: '' }] }, 12)).toBeUndefined();
  });
});

describe('status marks', () => {
  it('has text for the four that need it only', () => {
    expect(Object.keys(STATUS_MARK).sort()).toEqual(['draft', 'flagged', 'refused', 'stale']);
    expect(STATUS_MARK.flagged).toBe('Flagged by the checker');
  });
});
