import { beforeEach, describe, expect, it } from 'vitest';
import { KEY, loadSettings, SETTINGS, THREADS, useAsk } from '../src/lib/askstore';
import { useHelp } from '../src/lib/helpstate';
import { parse, serialise } from '../src/lib/io';
import { snapshot } from '../src/lib/session';
import { useStore } from '../src/lib/store';

const FAKE = 'sk-ant-test-0000', TEXT = 'the pelican question zq91';
const mem = new Map<string, string>();
const config = JSON.stringify({
  format: 'wmkeyboard-config', version: 1, appVersion: 1,
  sections: { settings: { keyboard_theme_id: { type: 'string', value: 't1' }, custom_layouts: { type: 'string', value: JSON.stringify([{ id: 'l1', name: 'One', layers: { letters: { keys: [] } } }]) } }, themes: [{ id: 't1', name: 'Theme', keyBackground: 1 }], statistics: { n: 3 } },
});
beforeEach(() => {
  mem.clear();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  useAsk.setState({ key: '', threads: [], current: null, spent: { week: '2020-01-06', usd: 0 } });
  useStore.getState().open(parse(config), 'a.wmconfig.json');
});

describe('ask storage', () => {
  it('keeps the key under wmks.askkey, and Forget key removes it', () => {
    useAsk.getState().setKey(`  ${FAKE} `);
    expect(mem.get(KEY)).toBe(FAKE);
    useAsk.getState().forget();
    expect(mem.has(KEY)).toBe(false);
  });
  it('never puts the key or a thread into a session, an export or wmks.help', () => {
    useAsk.getState().setKey(FAKE);
    useAsk.getState().save(null, { q: TEXT, a: TEXT, cost: 0.01, model: 'claude-opus-5-5', sent: [{ x: TEXT }] }, [{ role: 'user', content: TEXT }]);
    useHelp.getState().setFollow(false);
    expect(mem.get(THREADS)).toContain(TEXT);
    expect(mem.get(KEY)).toBe(FAKE);
    const doc = useStore.getState().doc!, out = [JSON.stringify(snapshot()), mem.get('wmks.help')!, ...(['config', 'layouts', 'theme'] as const).map(k => serialise(doc, k))];
    expect(out.length).toBe(5);
    for (const o of out) { expect(o).not.toContain(FAKE); expect(o).not.toContain(TEXT); }
  });
  it('adds a follow-up to the same thread and lists the newest first', () => {
    const a = useAsk.getState().save(null, { q: 'one', a: '1', cost: 0.5, model: 'm', sent: [] }, []), b = useAsk.getState().save(null, { q: 'two', a: '2', cost: 0.25, model: 'm', sent: [] }, []);
    useAsk.getState().save(a, { q: 'one more', a: '1b', cost: 0.25, model: 'm', sent: [] }, []);
    const s = useAsk.getState();
    expect(s.threads.map(t => t.id)).toEqual([a, b]);
    expect(s.threads[0].turns.length).toBe(2);
    expect(s.spent.usd).toBeCloseTo(1, 6);
    useAsk.getState().remove(a);
    expect(useAsk.getState().threads.map(t => t.id)).toEqual([b]);
  });
  it('starts the weekly total again on a new Monday, and saves the settings', () => {
    mem.set(SETTINGS, JSON.stringify({ model: 'claude-haiku-5-5', cap: 7, spent: { week: '2026-12-14', usd: 3 } }));
    expect(loadSettings(new Date(2026, 11, 18))).toEqual({ model: 'claude-haiku-5-5', cap: 7, spent: { week: '2026-12-14', usd: 3 } });
    expect(loadSettings(new Date(2026, 11, 21)).spent).toEqual({ week: '2026-12-21', usd: 0 });
    mem.set(SETTINGS, JSON.stringify({ model: 'gpt', cap: -1 }));
    expect(loadSettings()).toMatchObject({ model: 'claude-opus-5-5', cap: 5 });
  });
});
