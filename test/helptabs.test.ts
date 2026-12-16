import { beforeEach, describe, expect, it } from 'vitest';
import { load, useHelp } from '../src/lib/helpstate';

const box = { x: 100, y: 100, w: 400, h: 300 };
const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  Object.assign(globalThis, { innerWidth: 1000, innerHeight: 800 });
  useHelp.setState({ panels: [], open: null });
});

describe('help panel tabs', () => {
  it('saves the tab and page of a panel, and accepts a saved panel without them', () => {
    const { pin, setTab, setPage } = useHelp.getState();
    pin('setting:a', box); const k = useHelp.getState().panels[0].key;
    expect(useHelp.getState().panels[0].tab).toBeUndefined();
    setTab(k, 'manual'); setPage(k, 'emoji/gifs');
    expect(load().panels[0]).toMatchObject({ tab: 'manual', page: 'emoji/gifs' });
    const saved = JSON.parse(mem.get('wmks.help')!);
    delete saved.panels[0].tab; delete saved.panels[0].page; mem.set('wmks.help', JSON.stringify(saved));
    expect(load().panels[0]).toMatchObject({ key: k }); expect(load().panels[0].tab).toBeUndefined();
    saved.panels[0].tab = 'other'; saved.panels[0].page = 4; mem.set('wmks.help', JSON.stringify(saved));
    expect(load().panels[0].tab).toBeUndefined(); expect(load().panels[0].page).toBeUndefined();
  });
  it('pins a panel on a given tab, and forgets the page when the help changes', () => {
    const h = useHelp.getState();
    h.pin('card:manual', box, 'manual'); const k = useHelp.getState().panels[0].key;
    h.setPage(k, 'a/b'); h.go(k, 'setting:x');
    expect(useHelp.getState().panels[0]).toMatchObject({ tab: 'manual', page: undefined });
  });
});
