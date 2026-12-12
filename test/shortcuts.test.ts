import { beforeEach, describe, expect, it } from 'vitest';
import { useDisplay } from '../src/lib/display';
import { find, matches, SHORTCUTS } from '../src/lib/shortcuts';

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
  it('keeps . and > apart by Shift', () => { expect(find({ code: 'Period', ctrlKey: false, metaKey: false, altKey: false, shiftKey: true })?.id).toBe('text-up'); });
});
