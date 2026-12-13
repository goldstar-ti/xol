import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { area, changed, revertArea, stepsFor } from '../src/lib/wizard';
import { DEMO } from '../src/ui/wizard/demo';

const doc = () => parse(JSON.stringify({ format: 'wmkeyboard-config', version: 1, appVersion: 1, sections: { settings: { custom_layouts: { type: 'string', value: '[]' } }, themes: [], statistics: {} } }));

describe('wizard data', () => {
  it('shows only the goal steps and lists the rest as more', () => {
    const a = stepsFor(DEMO, 'press', doc());
    expect(a.shown.map(s => s.id)).toEqual(['delay']); expect(a.more.map(s => s.id)).toEqual(['height']);
    expect(stepsFor(DEMO, 'both', null).shown.map(s => s.id)).toEqual(['delay', 'height']);
  });
  it('leaves out a step whose skip is true', () => {
    const w = { ...DEMO, steps: DEMO.steps.map(s => s.id === 'height' ? { ...s, skip: () => true } : s) };
    expect(stepsFor(w, 'both', doc())).toMatchObject({ shown: [{ id: 'delay' }], more: [] });
  });
  it('groups by three path segments and reverts one area', () => {
    expect(area('settings.key_height.value')).toBe('settings.key_height.value');
    const start = doc(), now = structuredClone(start);
    now.settings.key_height = { type: 'int', value: 60 };
    const g = changed(start, now); expect([...g.keys()]).toEqual(['settings.key_height']);
    revertArea(now, start, 'settings.key_height');
    expect(now.settings.key_height).toBeUndefined();
  });
});
