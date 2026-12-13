import { beforeEach, describe, expect, it } from 'vitest';
import { parse } from '../src/lib/io';
import { applyPreset, capture, listPresets, presetsFor, removePreset, savePreset } from '../src/lib/presets';
import { useStore } from '../src/lib/store';

const mem = new Map<string, string>();
const config = JSON.stringify({ format: 'wmkeyboard-config', version: 1, appVersion: 1, sections: { settings: { custom_layouts: { type: 'string', value: '[]' } }, themes: [], statistics: {} } });
beforeEach(() => { mem.clear(); (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }; });

describe('presets', () => {
  it('saves, loads, replaces by name and removes', () => {
    const p = { name: 'Quick', wizard: 'w', step: 's', values: { long_press_delay: 200 } };
    savePreset(p); savePreset({ ...p, values: { long_press_delay: 250 } });
    expect(presetsFor('w', 's')).toEqual([{ ...p, values: { long_press_delay: 250 } }]);
    expect(presetsFor('w', 'other')).toEqual([]);
    removePreset(p); expect(listPresets()).toEqual([]);
  });
  it('reads a corrupt store as an empty list', () => {
    for (const bad of ['{nope', '{"a":1}', '[1,null,{"name":3}]']) { mem.set('wmks.presets', bad); expect(listPresets()).toEqual([]); }
    savePreset({ name: 'A', wizard: 'w', step: 's', values: {} }); expect(listPresets()).toHaveLength(1);
  });
  it('applies across documents and names a missing field', () => {
    const a = parse(config), b = parse(config), st = useStore.getState();
    st.open(a, 'a'); st.edit(d => { d.settings.long_press_delay = { type: 'int', value: 333 }; });
    const values = capture(useStore.getState().doc!, ['long_press_delay', 'key_height']);
    expect(values).toEqual({ long_press_delay: 333, key_height: null });
    savePreset({ name: 'Mine', wizard: 'w', step: 's', values: { ...values, gone_field: 1 } });
    st.open(b, 'b');
    let missing: string[] = [];
    st.edit(d => { missing = applyPreset(d, presetsFor('w', 's')[0], ['long_press_delay', 'key_height']); });
    expect(useStore.getState().doc!.settings.long_press_delay?.value).toBe(333);
    expect(missing).toEqual(['gone_field']);
  });
});
