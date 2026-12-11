import { beforeEach, describe, expect, it } from 'vitest';
import { opaque, parse, serialise } from '../src/lib/io';
import { clearRename, hasUnsaved, markSaved, isSession, rename, resume, snapshot } from '../src/lib/session';
import { useStore } from '../src/lib/store';

const config = JSON.stringify({
  format: 'wmkeyboard-config', version: 1, appVersion: 1,
  sections: {
    settings: { keyboard_theme_id: { type: 'string', value: 't1' }, custom_layouts: { type: 'string', value: JSON.stringify([{ id: 'l1', name: 'One', layers: { letters: { keys: [] } } }]) } },
    dictionary: { words: ['alpha', 'beta'] },
    themes: [{ id: 't1', name: 'Theme', keyBackground: 1 }],
    statistics: { n: 3 },
  },
});

describe('session', () => {
  beforeEach(() => useStore.getState().open(parse(config), 'a.wmconfig.json'));

  it('carries a rename through a resume, so the bar and the save agree', () => {
    rename('mine.wmconfig.json');
    const snap = JSON.parse(JSON.stringify(snapshot()));
    expect(snap.file).toBe('mine.wmconfig.json');
    expect(snap.renamed).toBe(true);
    clearRename();
    resume(snap);
    expect(useStore.getState().file).toBe('mine.wmconfig.json');
    expect(JSON.parse(JSON.stringify(snapshot())).renamed).toBe(true);
  });

  it('a session saved before renaming existed resumes unrenamed', () => {
    rename('mine.wmconfig.json');
    const { renamed: _drop, ...old } = JSON.parse(JSON.stringify(snapshot()));
    resume(old);
    expect(JSON.parse(JSON.stringify(snapshot())).renamed).toBe(false);
  });

  it('restores doc, base, versions and opaque sections', () => {
    const s = useStore.getState();
    s.edit(d => { d.themes[0].name = 'Renamed'; });
    s.keep('first');
    const snap = JSON.parse(JSON.stringify(snapshot()));
    const before = opaque.get();
    opaque.set({ rest: {}, order: [] });
    useStore.getState().open(parse(config), 'b.wmconfig.json');
    resume(snap);
    const r = useStore.getState();
    expect(r.doc).toEqual(snap.doc);
    expect(r.base).toEqual(snap.base);
    expect(r.versions).toEqual(snap.versions);
    expect(r.file).toBe('a.wmconfig.json');
    expect(opaque.get()).toEqual(before);
    expect(isSession(JSON.stringify(snapshot()))).toBe(true);
  });

  it('saves a config after resume that equals the one saved before', () => {
    const before = serialise(useStore.getState().doc!, 'config');
    resume(JSON.parse(JSON.stringify(snapshot())));
    expect(serialise(useStore.getState().doc!, 'config')).toBe(before);
  });
  it('counts a resumed session as unsaved, because it was never written to a file', () => {
    const s = useStore.getState();
    s.edit(d => { d.themes[0].name = 'Renamed'; });
    const snap = snapshot();
    markSaved();
    resume(snap);
    expect(hasUnsaved()).toBe(true);
  });

})
