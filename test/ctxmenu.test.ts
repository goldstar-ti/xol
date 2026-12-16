import { describe, expect, it } from 'vitest';
import { menuFor, next, type Item, type Target } from '../src/lib/ctxmenu';
import { SHORTCUTS } from '../src/lib/shortcuts';

const base: Target = { name: 'Long press', canUndo: true, canRedo: false, hover: true, pinned: false, clipboard: true };
const setting: Target = { ...base, id: 'setting:long_press_delay', field: 'long_press_delay', yours: true };
const all = (t: Target) => menuFor(t).flat();
const find = (t: Target, id: string) => all(t).find(i => i.id === id);
const keysOf = (id: string) => SHORTCUTS.find(s => s.id === id)!.keys;

describe('context menu entries', () => {
  it('offers help, the field, and the app for a setting row, in groups', () => {
    const g = menuFor(setting).map(x => x.map(i => i.id));
    expect(g).toEqual([['help', 'pin'], ['reset', 'copy'], ['undo', 'redo', 'hover', 'wizards', 'sheet']]);
    expect(find(setting, 'help')!.label).toBe('Open help for Long press');
    expect(find(setting, 'pin')!.label).toBe('Pin help for Long press');
  });
  it('disables Reset with its reason when the person has no value', () => {
    expect(find(setting, 'reset')).toEqual({ id: 'reset', label: 'Reset Long press to the default' });
    expect(find({ ...setting, yours: false }, 'reset')!.disabled).toBe('Long press already uses the default.');
  });
  it('treats a theme field as a field, and disables Copy without a clipboard', () => {
    const t = { ...base, name: 'corner radius', id: 'theme:radius', field: 'theme.radius', yours: false, clipboard: false };
    expect(find(t, 'reset')!.disabled).toBe('Corner radius already uses the default.');
    expect(find(t, 'copy')!.disabled).toBe('The clipboard is not available here.');
  });
  it('gives a card with no help id the card entries and no help or field group', () => {
    const t = { ...base, name: '', card: { id: 'timing', title: 'Timing' } };
    expect(menuFor(t).map(x => x.map(i => i.id))).toEqual([['hide', 'tidy'], ['undo', 'redo', 'hover', 'wizards', 'sheet']]);
    expect(find(t, 'hide')!.label).toBe('Hide the Timing card');
  });
  it('offers to hide the advice on a card only when the card shows it', () => {
    const t = { ...base, name: '', card: { id: 'timing', title: 'Timing', advice: true } };
    expect(menuFor(t).map(x => x.map(i => i.id))[0]).toEqual(['hide', 'advice', 'tidy']);
    expect(find(t, 'advice')!.label).toBe('Hide the advice on this card');
    expect(find({ ...t, card: { ...t.card, advice: false } }, 'advice')).toBeUndefined();
  });
  it('gives a plain button with only a quick label help but no pin and no field group', () => {
    const t = { ...base, name: 'Save' };
    expect(menuFor(t).map(x => x.map(i => i.id))[0]).toEqual(['help']);
    expect(find(t, 'reset')).toBeUndefined();
  });
  it('words the hover entry both ways', () => {
    expect(find(base, 'hover')!.label).toBe('Turn hover help off');
    expect(find({ ...base, hover: false }, 'hover')!.label).toBe('Turn hover help on');
  });
  it('disables Undo and Redo when there is nothing to do', () => {
    const t = { ...base, canUndo: false, canRedo: true };
    expect(find(t, 'undo')!.disabled).toBe('There is nothing to undo.');
    expect(find(t, 'redo')!.disabled).toBeUndefined();
    expect(find({ ...base, canRedo: false }, 'redo')!.disabled).toBe('There is nothing to redo.');
  });
  it('reads every shown key from the shortcuts table', () => {
    const t = { ...setting, card: { id: 'c', title: 'C' } };
    expect(Object.fromEntries(all(t).filter(i => i.keys).map(i => [i.id, i.keys]))).toEqual({
      help: keysOf('help'), tidy: keysOf('tidy'), undo: keysOf('undo'), redo: keysOf('redo'), hover: keysOf('hover-help'), wizards: keysOf('wizards'), sheet: keysOf('sheet'),
    });
  });
});

describe('arrow movement', () => {
  const it3: Item[] = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B', disabled: 'no' }, { id: 'c', label: 'C' }];
  it('skips a disabled entry and wraps', () => {
    expect(next(it3, 0, 1)).toBe(2);
    expect(next(it3, 2, 1)).toBe(0);
    expect(next(it3, 0, -1)).toBe(2);
    expect(next(it3, -1, 1)).toBe(0);
    expect(next(it3, it3.length, -1)).toBe(2);
  });
  it('stays put when nothing is enabled', () => expect(next([{ id: 'x', label: 'X', disabled: 'no' }], 0, 1)).toBe(0));
});
