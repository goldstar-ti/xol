import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDisplay } from '../src/lib/display';
import { useHelp } from '../src/lib/helpstate';
import { find, hooks, matches, SHORTCUTS } from '../src/lib/shortcuts';

const mem = new Map<string, string>();
beforeEach(() => { mem.clear(); (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }; useDisplay.setState({ zoom: 1, text: 1 }); });

const ev = (s: (typeof SHORTCUTS)[number], over = {}) => ({ code: s.code, ctrlKey: !!s.ctrl, metaKey: false, altKey: false, shiftKey: !!s.shift, target: { tagName: 'DIV' }, ...over });

describe('shortcut table', () => {
  it('matches each entry on its own keys', () => { for (const s of SHORTCUTS) expect(find(ev(s))?.id).toBe(s.id); });
  it('has no two entries that match one event', () => {
    for (const s of SHORTCUTS) for (const shiftKey of [false, true]) for (const ctrlKey of [false, true]) {
      const e = ev(s, { shiftKey, ctrlKey }); expect(SHORTCUTS.filter(x => matches(x, e)).length).toBeLessThanOrEqual(1);
    }
  });
  it('ignores every bare entry inside an input, a textarea, a select and a contenteditable', () => {
    for (const s of SHORTCUTS.filter(x => x.bare)) for (const t of [{ tagName: 'INPUT' }, { tagName: 'TEXTAREA' }, { tagName: 'SELECT' }, { tagName: 'DIV', isContentEditable: true }]) expect(matches(s, ev(s, { target: t }))).toBe(false);
  });
  it('ignores every bare entry with Ctrl, Meta or Alt held', () => {
    for (const s of SHORTCUTS.filter(x => x.bare)) for (const k of ['ctrlKey', 'metaKey', 'altKey']) expect(matches(s, ev(s, { [k]: true }))).toBe(false);
  });
  it('zooms in with . and back to 1 with m', () => {
    const run = (id: string) => SHORTCUTS.find(s => s.id === id)!.run();
    run('zoom-in'); run('zoom-in'); expect(useDisplay.getState().zoom).toBe(1.1);
    run('zoom-reset'); expect(useDisplay.getState().zoom).toBe(1);
    run('text-down'); expect(useDisplay.getState().text).toBe(0.95); run('text-reset'); expect(useDisplay.getState().text).toBe(1);
  });
  it('runs the tidy hook on r and the theme hook on t', () => {
    const calls: string[] = [], was = { ...hooks };
    hooks.tidy = () => calls.push('tidy'); hooks.theme = () => calls.push('theme');
    for (const [code, id] of [['KeyR', 'tidy'], ['KeyT', 'theme']]) { const e = { code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, target: { tagName: 'DIV' } }; expect(find(e)?.id).toBe(id); find(e)!.run(); }
    Object.assign(hooks, was);
    expect(calls).toEqual(['tidy', 'theme']);
  });
  it('runs the wizards hook on w', () => {
    const was = hooks.wizards; let n = 0; hooks.wizards = () => { n++; };
    const e = { code: 'KeyW', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, target: { tagName: 'DIV' } };
    expect(find(e)?.id).toBe('wizards'); find(e)!.run(); hooks.wizards = was;
    expect(n).toBe(1);
  });
  it('runs the manual hook on g', () => {
    const was = hooks.manual; let n = 0; hooks.manual = () => { n++; };
    const e = { code: 'KeyG', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, target: { tagName: 'DIV' } };
    expect(find(e)?.id).toBe('manual'); find(e)!.run(); hooks.manual = was;
    expect(n).toBe(1);
  });
  it('toggles hover help on h, and opens help on F1 even inside a text box', () => {
    useHelp.setState({ hover: true });
    const e = { code: 'KeyH', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, target: { tagName: 'DIV' } };
    expect(find(e)?.id).toBe('hover-help'); find(e)!.run(); expect(useHelp.getState().hover).toBe(false); find(e)!.run(); expect(useHelp.getState().hover).toBe(true);
    expect(find({ ...e, code: 'KeyH', target: { tagName: 'INPUT' } })).toBeUndefined();
    const was = hooks.help; let n = 0; hooks.help = () => { n++; };
    const f1 = { ...e, code: 'F1', target: { tagName: 'INPUT' } };
    expect(find(f1)?.id).toBe('help'); find(f1)!.run(); hooks.help = was;
    expect(n).toBe(1);
  });
  it('keeps . and > apart by Shift', () => { expect(find({ code: 'Period', ctrlKey: false, metaKey: false, altKey: false, shiftKey: true })?.id).toBe('text-up'); });
  describe('in a text box or a dialog', () => {
    afterEach(() => { vi.unstubAllGlobals(); });
    const entry = (id: string) => SHORTCUTS.find(s => s.id === id)!;
    it('leaves undo and redo to the text box, and still saves and finds', () => {
      for (const id of ['undo', 'redo', 'redo-y']) expect(matches(entry(id), ev(entry(id), { target: { tagName: 'INPUT' } }))).toBe(false);
      for (const id of ['save', 'find']) expect(matches(entry(id), ev(entry(id), { target: { tagName: 'TEXTAREA' } }))).toBe(true);
    });
    it('leaves every entry but save and find alone while a dialog is open', () => {
      vi.stubGlobal('document', { querySelector: (q: string) => q === 'dialog[open]' ? {} : null });
      for (const s of SHORTCUTS) expect(matches(s, ev(s)), s.id).toBe(!!s.always);
    });
    it('runs undo again once the dialog closes', () => {
      vi.stubGlobal('document', { querySelector: () => null });
      expect(matches(entry('undo'), ev(entry('undo')))).toBe(true);
    });
  });
});
