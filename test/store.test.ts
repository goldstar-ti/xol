import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parse } from '../src/lib/io';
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
