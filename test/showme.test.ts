import { beforeEach, describe, expect, it } from 'vitest';
import { useCanvas } from '../src/lib/canvas';
import { current } from '../src/lib/helppanels';
import { useHelp } from '../src/lib/helpstate';
import { endShowFor, range } from '../src/lib/preview';
import { overlay, showValues, useShow } from '../src/lib/showme';
import type { Theme } from '../src/lib/types';

const theme = () => ({ id: 't', name: 'T', keyOverrides: {}, assets: {}, corner_radius: 4 }) as unknown as Theme;
const shown = (f: string, v?: unknown) => ({ id: 'x', f, card: 'c', v });

describe('showValues', () => {
  it('gives the three bounds of a bounded field', () => expect(showValues('long_press_delay')).toEqual({ lowest: 100, default: 300, highest: 3000 }));
  it('leaves a missing bound undefined', () => {
    expect(range('ai_button_x')?.def).toBeNull();
    expect(showValues('ai_button_x')).toEqual({ lowest: undefined, default: undefined, highest: undefined });
  });
});

describe('overlay', () => {
  it('lays a setting over an absent pref and an existing one', () => {
    const none = overlay({}, undefined, shown('long_press_delay', 900));
    expect(none.settings.long_press_delay.value).toBe(900);
    const have = { long_press_delay: { type: 'int', value: 400 } } as any, got = overlay(have, undefined, shown('long_press_delay', 900));
    expect(got.settings.long_press_delay.value).toBe(900);
    expect(have.long_press_delay.value).toBe(400);
  });
  it('lays a theme field over a copy of the theme', () => {
    const t = theme(), o = overlay({}, t, shown('theme.corner_radius', 9));
    expect((o.theme as any).corner_radius).toBe(9);
    expect((t as any).corner_radius).toBe(4);
  });
  it('clamps an out-of-range value as a real write does', () => expect(overlay({}, undefined, shown('long_press_delay', 99999)).settings.long_press_delay.value).toBe(3000));
  it('returns the inputs themselves when no value is shown', () => {
    const s = {}, t = theme();
    for (const sh of [null, shown('long_press_delay')]) { const o = overlay(s, t, sh); expect(o.settings).toBe(s); expect(o.theme).toBe(t); }
  });
  it('leaves its inputs deep-equal to a clone taken before', () => {
    const s = { long_press_delay: { type: 'int', value: 400 } } as any, t = theme(), before = structuredClone({ s, t });
    overlay(s, t, shown('long_press_delay', 900)); overlay(s, t, shown('theme.corner_radius', 9));
    expect({ s, t }).toEqual(before);
  });
});

describe('the show store', () => {
  beforeEach(() => useShow.getState().stop());
  it('starts, picks a value from the range and stops', () => {
    const s = useShow.getState();
    s.start('setting:long_press_delay', 'long_press_delay', 'timing');
    expect(useShow.getState().shown).toMatchObject({ id: 'setting:long_press_delay', f: 'long_press_delay', card: 'timing' });
    useShow.getState().pick('highest');
    expect(useShow.getState().shown).toMatchObject({ which: 'highest', v: 3000 });
    useShow.getState().pick('default');
    expect(useShow.getState().shown?.v).toBe(300);
    useShow.getState().stop();
    expect(useShow.getState().shown).toBeNull();
  });
  it('picks nothing when not showing', () => { useShow.getState().pick('lowest'); expect(useShow.getState().shown).toBeNull(); });
});

const ID = 'setting:long_press_delay', box = { x: 100, y: 100, w: 400, h: 300 };
const mem = new Map<string, string>();
const begin = () => useShow.getState().start(ID, 'long_press_delay', 'timing');
const panel = () => useHelp.getState().panels[0];
beforeEach(() => {
  mem.clear();
  Object.assign(globalThis, { innerWidth: 1000, innerHeight: 800, localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } });
  useHelp.setState({ panels: [], open: null });
  useCanvas.getState().open('doc', ['timing']);
});

describe('a card Show me unhid', () => {
  it('is hidden again when Show me stops, and one that was shown is left alone', () => {
    begin();
    expect(useCanvas.getState().hidden).not.toContain('timing');
    useShow.getState().stop();
    expect(useCanvas.getState().hidden).toContain('timing');
    useCanvas.getState().show('timing');
    begin(); useShow.getState().stop();
    expect(useCanvas.getState().hidden).not.toContain('timing');
  });
});

describe('Show me cannot get stuck', () => {
  it('ends when the panel showing its entry is closed', () => {
    useHelp.getState().pin(ID, box); begin();
    expect(useShow.getState().shown).not.toBeNull();
    useHelp.getState().close(panel().key);
    expect(useShow.getState().shown).toBeNull();
  });
  it('ends when the panel is routed to another entry', () => {
    useHelp.getState().pin(ID, box); begin();
    useHelp.getState().go(panel().key, 'setting:other');
    expect(current(panel())).toBe('setting:other');
    expect(useShow.getState().shown).toBeNull();
  });
  it('carries on while a panel still shows its entry, and while its popover is open', () => {
    useHelp.getState().pin(ID, box); begin();
    useHelp.getState().move(panel().key, { ...box, x: 200 });
    expect(useShow.getState().shown).not.toBeNull();
    useHelp.getState().close(panel().key);
    begin(); useHelp.getState().show({ id: ID, text: '', anchor: { x: 0, y: 0, w: 1, h: 1 }, stage: 'rich' });
    expect(useShow.getState().shown).not.toBeNull();
  });
});

describe('a write to the shown field', () => {
  it('ends Show me, and a write to another field does not', () => {
    begin();
    endShowFor(['theme.corner_radius']);
    expect(useShow.getState().shown).not.toBeNull();
    endShowFor(['long_press_delay']);
    expect(useShow.getState().shown).toBeNull();
  });
});

describe('showing several fields at once', () => {
  it('lays every field over the preview and leaves the inputs alone', () => {
    const s = { long_press_delay: { type: 'int', value: 400 } } as any, t = theme(), before = structuredClone({ s, t });
    const o = overlay(s, t, { id: 'ask:x', f: 'long_press_delay', card: '', v: 900, also: { 'theme.corner_radius': 9 } });
    expect(o.settings.long_press_delay.value).toBe(900);
    expect((o.theme as any).corner_radius).toBe(9);
    expect({ s, t }).toEqual(before);
  });
  it('holds them in the store without a document, and stop restores', () => {
    useShow.getState().preview('ask:y', { long_press_delay: 900, 'theme.corner_radius': 9 });
    expect(useShow.getState().shown).toMatchObject({ f: 'long_press_delay', v: 900, also: { 'theme.corner_radius': 9 } });
    useShow.getState().stop();
    expect(useShow.getState().shown).toBeNull();
  });
});
