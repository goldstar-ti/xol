import { beforeEach, describe, expect, it } from 'vitest';
import { load, ordered, snapMs, useHelp } from '../src/lib/helpstate';

const D = { follow: true, internal: false, advice: true, hiddenAdvice: [] as string[], panels: [], docks: { left: 480, right: 480, top: 320, bottom: 320 } };
const box = { x: 100, y: 100, w: 400, h: 300 };

const mem = new Map<string, string>();
const store = () => { (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }; };
beforeEach(() => {
  mem.clear(); store(); Object.assign(globalThis, { innerWidth: 1000, innerHeight: 800 });
  useHelp.setState({ hover: true, labelDelay: 500, richDelay: 2000, ...D, open: null });
});

describe('help state', () => {
  it('starts with hover on, 0.5 s and 2 s', () => expect(load()).toEqual({ hover: true, labelDelay: 500, richDelay: 2000, ...D }));
  it('clamps a delay to 0 to 5000 on a 100 ms grid', () => {
    expect([snapMs(-300), snapMs(7000), snapMs(449), snapMs(451), snapMs(0)]).toEqual([0, 5000, 400, 500, 0]);
    mem.set('wmks.help', JSON.stringify({ labelDelay: 90000, richDelay: -5 }));
    expect(load()).toMatchObject({ labelDelay: 5000, richDelay: 5000 });
  });
  it('hides internal settings by default, and saves the switch', () => {
    expect(load().internal).toBe(false);
    useHelp.getState().setInternal(true);
    expect(load().internal).toBe(true);
  });
  it('gives the default for a bad saved internal switch', () => {
    for (const v of ['yes', 1, null]) { mem.set('wmks.help', JSON.stringify({ internal: v })); expect(load().internal).toBe(false); }
  });
  it('gives the defaults for a bad saved advice switch and list, keeping only distinct strings', () => {
    for (const v of ['yes', 1, null]) { mem.set('wmks.help', JSON.stringify({ advice: v, hiddenAdvice: v })); expect(load()).toMatchObject({ advice: true, hiddenAdvice: [] }); }
    mem.set('wmks.help', JSON.stringify({ hiddenAdvice: ['timing', 3, 'timing', null, 'corners'] }));
    expect(load().hiddenAdvice).toEqual(['timing', 'corners']);
  });
  it('hides advice per card, shows it all again, and saves the switch', () => {
    const h = useHelp.getState();
    h.hideAdvice('timing'); h.hideAdvice('timing'); h.hideAdvice('corners');
    expect(load().hiddenAdvice).toEqual(['timing', 'corners']);
    h.showAllAdvice(); h.setAdvice(false);
    expect(load()).toMatchObject({ advice: false, hiddenAdvice: [] });
  });
  it('moves a panel to another entry with history', () => {
    const h = useHelp.getState(); h.pin('setting:a', box);
    const key = useHelp.getState().panels[0].key; h.go(key, 'setting:b');
    expect(useHelp.getState().panels[0].hist).toEqual({ ids: ['setting:a', 'setting:b'], at: 1 });
  });
  it('falls back for a bad saved value', () => {
    for (const raw of ['not json', '5', 'null', JSON.stringify({ hover: 'yes', labelDelay: 'soon', richDelay: null })]) {
      mem.set('wmks.help', raw);
      expect(load()).toEqual({ hover: true, labelDelay: 500, richDelay: 2000, ...D });
    }
  });
  it('keeps the rich delay at or above the label delay', () => {
    expect(ordered(1000, 500)).toEqual({ labelDelay: 1000, richDelay: 1000 });
    mem.set('wmks.help', JSON.stringify({ labelDelay: 3000, richDelay: 1000 }));
    expect(load()).toMatchObject({ labelDelay: 3000, richDelay: 3000 });
    useHelp.getState().setDelay('label', 2500);
    expect(useHelp.getState()).toMatchObject({ labelDelay: 2500, richDelay: 2500 });
    useHelp.getState().setDelay('rich', 1000);
    expect(useHelp.getState()).toMatchObject({ labelDelay: 2500, richDelay: 2500 });
    useHelp.getState().setDelay('rich', 4000);
    expect(useHelp.getState().richDelay).toBe(4000);
  });
  it('saves the settings but not the open help, and closes help when hover goes off', () => {
    useHelp.getState().show({ text: 'x', anchor: { x: 0, y: 0, w: 1, h: 1 }, stage: 'label' });
    useHelp.getState().setHover(false);
    expect(useHelp.getState().open).toBeNull();
    expect(JSON.parse(mem.get('wmks.help')!)).toEqual({ hover: false, labelDelay: 500, richDelay: 2000, ...D });
  });
  it('starts with Follow on, no panels and the dock sizes', () => {
    expect(load()).toMatchObject(D);
  });
  it('saves panels, Follow and dock sizes and loads them back', () => {
    const h = useHelp.getState();
    h.pin('setting:a', box); h.setFollow(false); h.setDock('left', 360);
    const key = useHelp.getState().panels[0].key;
    h.dock(key, 'right');
    expect(load()).toMatchObject({ follow: false, docks: { ...D.docks, left: 360 }, panels: [{ key, dock: 'right', locked: false, box, hist: { ids: ['setting:a'], at: 0 } }] });
  });
  it('drops a saved panel with the wrong shape and keeps the rest', () => {
    const ok = { key: 'k', hist: { ids: ['x'], at: 0 }, box, locked: false };
    const bad = [{ ...ok, key: 3 }, { ...ok, hist: { ids: [], at: 0 } }, { ...ok, hist: { ids: ['x'], at: 4 } }, { ...ok, box: { ...box, w: 'wide' } }, { ...ok, dock: 'middle' }, { ...ok, locked: 'no' }, null, 'panel'];
    mem.set('wmks.help', JSON.stringify({ panels: [...bad, ok] }));
    expect(load().panels).toEqual([{ ...ok, dock: undefined }]);
  });
  it('fits a saved box inside the window on load', () => {
    mem.set('wmks.help', JSON.stringify({ panels: [{ key: 'k', hist: { ids: ['x'], at: 0 }, box: { x: 5000, y: 5000, w: 400, h: 300 }, locked: false }] }));
    expect(load().panels[0].box).toMatchObject({ x: 600, y: 768 });
  });
  it('pins a panel, clears the popover, and stacks a second one under the first', () => {
    const h = useHelp.getState();
    h.show({ id: 'setting:a', text: 'x', anchor: { x: 0, y: 0, w: 1, h: 1 }, stage: 'rich' });
    h.pin('setting:a', box);
    expect(useHelp.getState().open).toBeNull();
    useHelp.getState().pin('setting:b', { x: 700, y: 50, w: 300, h: 200 });
    const [a, b] = useHelp.getState().panels;
    expect(a.box).toEqual(box);
    expect(b.box).toMatchObject({ x: box.x, y: box.y + box.h + 8, w: box.w, h: 200 });
  });
  it('routes help to the newest unlocked panel in Follow mode only', () => {
    const h = useHelp.getState();
    expect(h.route('setting:z')).toBe(false);
    h.pin('setting:a', box);
    expect(useHelp.getState().route('setting:b')).toBe(true);
    expect(useHelp.getState().panels[0].hist).toEqual({ ids: ['setting:a', 'setting:b'], at: 1 });
    useHelp.getState().setFollow(false);
    expect(useHelp.getState().route('setting:c')).toBe(false);
    expect(useHelp.getState().panels[0].hist.ids).toHaveLength(2);
  });
  it('leaves a locked panel alone and routes to the next unlocked one', () => {
    const h = useHelp.getState();
    h.pin('setting:a', box);
    useHelp.getState().pin('setting:b', box);
    const [a, b] = useHelp.getState().panels;
    useHelp.getState().lock(b.key);
    expect(useHelp.getState().route('setting:c')).toBe(true);
    expect(useHelp.getState().panels.map(p => p.hist.ids)).toEqual([['setting:a', 'setting:c'], ['setting:b']]);
    useHelp.getState().lock(a.key);
    expect(useHelp.getState().route('setting:d')).toBe(false);
  });
  it('moves, navigates, undocks and closes a panel', () => {
    useHelp.getState().pin('setting:a', box);
    const k = useHelp.getState().panels[0].key;
    useHelp.getState().route('setting:b');
    useHelp.getState().nav(k, 'back');
    expect(useHelp.getState().panels[0].hist.at).toBe(0);
    useHelp.getState().dock(k, 'left');
    useHelp.getState().dock(k, undefined, { ...box, x: 40 });
    expect(useHelp.getState().panels[0]).toMatchObject({ dock: undefined, box: { x: 40 } });
    useHelp.getState().close(k);
    expect(useHelp.getState().panels).toEqual([]);
  });
});
