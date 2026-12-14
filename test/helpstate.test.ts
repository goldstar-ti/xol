import { beforeEach, describe, expect, it } from 'vitest';
import { load, ordered, snapMs, useHelp } from '../src/lib/helpstate';

const mem = new Map<string, string>();
const store = () => { (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }; };
beforeEach(() => { mem.clear(); store(); useHelp.setState({ hover: true, labelDelay: 500, richDelay: 2000, open: null }); });

describe('help state', () => {
  it('starts with hover on, 0.5 s and 2 s', () => expect(load()).toEqual({ hover: true, labelDelay: 500, richDelay: 2000 }));
  it('clamps a delay to 0 to 5000 on a 100 ms grid', () => {
    expect([snapMs(-300), snapMs(7000), snapMs(449), snapMs(451), snapMs(0)]).toEqual([0, 5000, 400, 500, 0]);
    mem.set('wmks.help', JSON.stringify({ labelDelay: 90000, richDelay: -5 }));
    expect(load()).toMatchObject({ labelDelay: 5000, richDelay: 5000 });
  });
  it('falls back for a bad saved value', () => {
    for (const raw of ['not json', '5', 'null', JSON.stringify({ hover: 'yes', labelDelay: 'soon', richDelay: null })]) {
      mem.set('wmks.help', raw);
      expect(load()).toEqual({ hover: true, labelDelay: 500, richDelay: 2000 });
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
    expect(JSON.parse(mem.get('wmks.help')!)).toEqual({ hover: false, labelDelay: 500, richDelay: 2000 });
  });
});
