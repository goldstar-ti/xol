import { describe, expect, it } from 'vitest';
import { GROUPS } from '../src/ui/Rail';
import { REGISTRY } from '../src/ui/registry';
import { parse } from '../src/lib/io';

const IDS = ['layouts', 'rows', 'preview', 'panel', 'select', 'theme-preview', 'theme-panel', 'settings', 'outline', 'widgets', 'your-data'];
const config = parse(JSON.stringify({ format: 'wmkeyboard-config', version: 1, appVersion: 1, sections: { settings: { custom_layouts: { type: 'string', value: '[]' } }, themes: [] } }));
const theme = parse(JSON.stringify({ id: 't', name: 'T', keyBackground: 1, keyOverrides: {}, assets: {} }));

describe('card registry', () => {
  it('lists every card once', () => {
    const ids = REGISTRY.map(e => e.id);
    for (const id of IDS) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('puts each card in a known group', () => { for (const e of REGISTRY) expect(GROUPS).toContain(e.group); });
  it('shows the rows and settings cards only for a config', () => {
    const on = (d: typeof config) => REGISTRY.filter(e => e.when(d)).map(e => e.id);
    expect(on(config)).toEqual(expect.arrayContaining(['rows', 'settings', 'outline']));
    expect(on(theme)).not.toContain('settings');
    expect(on(theme)).not.toContain('rows');
  });
});
