import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { diff, parse, serialise } from '../src/lib/io';
import { coerce, removeAt, sections, setAt, unlock } from '../src/lib/personal';
import { resume, snapshot } from '../src/lib/session';
import { findSettings } from '../src/ui/SettingsBrowser';
import { useStore } from '../src/lib/store';
import { JsonTree } from '../src/ui/JsonTree';

const ORDER = ['dictionary', 'settings', 'statistics', 'themes', 'vocab'];
const source = {
  format: 'wmkeyboard-config', version: 1, appVersion: 1,
  sections: {
    dictionary: { words: ['alpha', 'beta'], api_key: 'sk-secret-123' },
    settings: { keyboard_theme_id: { type: 'string', value: 't1' }, custom_layouts: { type: 'string', value: '[]' } },
    statistics: { totalChars: 4, big: 1.5, nested: { token: 'tok-456', n: 2 } },
    themes: [{ id: 't1', name: 'Theme', keyBackground: 1 }],
    vocab: Array.from({ length: 5000 }, (_, i) => ({ w: `word${i}`, n: i })),
  },
};
const text = JSON.stringify(source);
const load = () => useStore.getState().open(parse(text), 'a.wmconfig.json');
const saved = () => JSON.parse(serialise(useStore.getState().doc!, 'config'));

describe('personal data', () => {
  beforeEach(load);

  it('saves a config with every section locked as the original', () => {
    expect(saved()).toEqual(source);
    expect(Object.keys(saved().sections)).toEqual(ORDER);
  });

  it('lists the opaque sections with a count and a size', () => {
    const list = sections(useStore.getState().doc!);
    expect(list.map(s => s.name)).toEqual(['dictionary', 'statistics', 'vocab']);
    expect(list.find(s => s.name === 'vocab')!.count).toBe(5000);
    expect(list.every(s => !s.editable && s.size > 0)).toBe(true);
  });

  it('unlocking one section and changing one value changes only that path, in the original key order', () => {
    unlock('statistics');
    expect(useStore.getState().doc!.extra.statistics).toBe(useStore.getState().base!.extra.statistics);
    expect(diff(useStore.getState().base, useStore.getState().doc)).toEqual([]);
    useStore.getState().edit(d => setAt(d, ['statistics', 'totalChars'], 9));
    const out = saved(), want = structuredClone(source) as typeof source;
    expect(diff(useStore.getState().base, useStore.getState().doc).map(c => c.path)).toEqual(['extra.statistics.totalChars']);
    want.sections.statistics.totalChars = 9;
    expect(out).toEqual(want);
    expect(Object.keys(out.sections)).toEqual(ORDER);
    expect(out.sections.vocab).toEqual(source.sections.vocab);
  });

  it('undoes an edit and a delete, and lets the original through again', () => {
    unlock('dictionary');
    useStore.getState().edit(d => removeAt(d, ['dictionary', 'words', 0]));
    expect(saved().sections.dictionary.words).toEqual(['beta']);
    useStore.getState().undo();
    expect(saved()).toEqual(source);
  });

  it('survives a session snapshot and resume, and an older session without extra', () => {
    unlock('statistics');
    useStore.getState().edit(d => setAt(d, ['statistics', 'big'], 2.5));
    const snap = JSON.parse(JSON.stringify(snapshot()));
    load(); resume(snap);
    expect(saved().sections.statistics.big).toBe(2.5);
    const old = JSON.parse(JSON.stringify(snapshot())); delete old.doc.extra; delete old.base.extra;
    resume(old);
    expect(useStore.getState().doc!.extra).toEqual({});
    expect(saved()).toEqual(source);
  });

  it('keeps a number a number and an integer an integer', () => {
    expect(coerce(3, '4')).toBe(4);
    expect(coerce(3, '4.5')).toBeUndefined();
    expect(coerce(1.5, '2')).toBe(2);
    expect(coerce(3, 'abc')).toBeUndefined();
    expect(coerce(3, '')).toBeUndefined();
    expect(coerce('a', '12')).toBe('12');
  });

  it('never renders a masked value until it is revealed', () => {
    const doc = useStore.getState().doc!;
    for (const name of ['dictionary', 'statistics']) {
      const html = renderToStaticMarkup(createElement(JsonTree, { name, value: sections(doc).find(s => s.name === name)!.value, open: 4 }));
      expect(html).not.toContain('sk-secret-123');
      expect(html).not.toContain('tok-456');
      expect(html).toContain('aria-label="Reveal ');
    }
  });

  it('draws one page of a large section, and nothing of a collapsed one', () => {
    const html = renderToStaticMarkup(createElement(JsonTree, { name: 'vocab', value: source.sections.vocab }));
    expect((html.match(/<li/g) ?? []).length).toBeLessThan(260);
    expect(html).toContain('Show more');
    expect(renderToStaticMarkup(createElement(JsonTree, { name: 'vocab', value: source.sections.vocab, open: 0 }))).not.toContain('<ul><li');
  });

  it('keeps secret settings out of the command bar but lists them for the browser', () => {
    expect(findSettings('').some(r => r.k === 'hf_token')).toBe(false);
    expect(findSettings('', true).some(r => r.k === 'hf_token')).toBe(true);
  });
});

describe('personal data after a non-config file opens', () => {
  it('lists no sections for a layouts file', () => {
    useStore.getState().open(parse(text), 'a.wmconfig.json');
    useStore.getState().open(parse(JSON.stringify({ format: 'wmkeyboard-layouts', version: 1, layouts: [] })), 'b.wmlayouts.json');
    expect(sections(useStore.getState().doc!)).toEqual([]);
  });
});
