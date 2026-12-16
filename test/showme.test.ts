import { beforeEach, describe, expect, it } from 'vitest';
import { range } from '../src/lib/preview';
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
    expect(useShow.getState().shown).toEqual({ id: 'setting:long_press_delay', f: 'long_press_delay', card: 'timing' });
    useShow.getState().pick('highest');
    expect(useShow.getState().shown).toMatchObject({ which: 'highest', v: 3000 });
    useShow.getState().pick('default');
    expect(useShow.getState().shown?.v).toBe(300);
    useShow.getState().stop();
    expect(useShow.getState().shown).toBeNull();
  });
  it('picks nothing when not showing', () => { useShow.getState().pick('lowest'); expect(useShow.getState().shown).toBeNull(); });
});
