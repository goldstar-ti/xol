import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { diff, parse, serialise } from '../src/lib/io';
import { useStore } from '../src/lib/store';

const config = JSON.stringify({
  format: 'wmkeyboard-config', version: 1, appVersion: 1,
  sections: {
    settings: { keyboard_theme_id: { type: 'string', value: 't1' }, custom_layouts: { type: 'string', value: JSON.stringify([{ id: 'l1', name: 'One', layers: { letters: { keys: [] } } }]) } },
    dictionary: { words: [] },
    themes: [{ id: 't1', name: 'Theme', keyBackground: 1, keyText: 2 }],
    statistics: {},
  },
});
const set = (k: string, v: number) => useStore.getState().edit(d => { (d.themes[0] as Record<string, unknown>)[k] = v; });
const val = (k: string) => (useStore.getState().doc!.themes[0] as Record<string, unknown>)[k];

describe('undo coalescing', () => {
  beforeEach(() => { vi.useFakeTimers(); useStore.getState().open(parse(config), 'a.wmconfig.json'); });
  afterEach(() => vi.useRealTimers());

  it('undoes ten quick edits to one field in one step', () => {
    for (let i = 10; i < 20; i++) { set('keyBackground', i); vi.advanceTimersByTime(50); }
    useStore.getState().undo();
    expect(val('keyBackground')).toBe(1);
    expect(useStore.getState().past).toHaveLength(0);
  });

  it('undoes edits to different fields separately', () => {
    set('keyBackground', 5); set('keyText', 6);
    useStore.getState().undo();
    expect(val('keyText')).toBe(2);
    expect(val('keyBackground')).toBe(5);
  });

  it('starts a new step after a pause', () => {
    set('keyBackground', 5); vi.advanceTimersByTime(1500); set('keyBackground', 6);
    useStore.getState().undo();
    expect(val('keyBackground')).toBe(5);
  });

  it('starts a new step after an undo', () => {
    set('keyBackground', 5); vi.advanceTimersByTime(1500); set('keyBackground', 6);
    useStore.getState().undo(); set('keyBackground', 7);
    useStore.getState().undo();
    expect(val('keyBackground')).toBe(5);
  });
});

describe('startBackup', () => {
  const layouts = JSON.stringify({ format: 'wmkeyboard-layouts', version: 1, appVersion: 7, appVersionName: '1.2', layouts: [{ id: 'a', name: 'A', layers: {} }], icons: [] });
  beforeEach(() => useStore.getState().open(parse(layouts), 'a.wmlayouts.json'));

  it('converts a layouts file to an empty partial backup with an empty change list', () => {
    useStore.getState().startBackup();
    const { doc, base } = useStore.getState();
    expect(doc).toBe(base);
    expect(doc).toMatchObject({ kind: 'config', settings: {}, themes: [], partial: true, env: { format: 'wmkeyboard-config', version: 1, appVersion: 7, appVersionName: '1.2' } });
    expect(diff(base, doc)).toEqual([]);
    useStore.getState().edit(d => { d.settings.key_height = { type: 'float', value: 50 }; });
    expect(diff(useStore.getState().base, useStore.getState().doc).map(c => c.path)).toEqual(['settings.key_height']);
  });

  it('serialises a partial backup with only sections.settings', () => {
    useStore.getState().startBackup();
    useStore.getState().edit(d => { d.settings.key_height = { type: 'float', value: 50 }; });
    const out = JSON.parse(serialise(useStore.getState().doc!, 'config'));
    expect(out.format).toBe('wmkeyboard-config');
    expect(Object.keys(out.sections)).toEqual(['settings']);
    expect(out.sections.settings).toEqual({ key_height: { type: 'float', value: 50 } });
    expect(JSON.stringify(out)).not.toContain('custom_layouts');
  });
});
