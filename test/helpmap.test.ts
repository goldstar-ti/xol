import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { build } from '../scripts/helpmap/build.mjs';
// @ts-expect-error a plain script with no types
import { classify } from '../scripts/helpmap/classes.mjs';

type Entry = { cls: string; via: string; title?: string; res?: string; why?: string; basis: string[]; help?: string; description?: string };
const read = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const map: Record<string, Entry> = JSON.parse(read('src/schema/help.map.json'));
const catalog: { k: string; t?: string }[] = JSON.parse(read('src/schema/settings.catalog.json'));
const overrides: Record<string, { reason?: string }> = JSON.parse(read('scripts/help-map.overrides.json'));
const report = read('docs/help-map-report.md');
const unmapped = [...report.slice(report.indexOf('## Unmapped keys'), report.indexOf('## Twenty')).matchAll(/^- `([a-z0-9_]+)`/gm)].map(m => m[1]);

describe('help map', () => {
  it('classes every stored password, secret or token as a credential', () => {
    const leaks = catalog.filter(e => /(?:password|passphrase|secret|token)$/.test(e.k) && map[e.k] && map[e.k].cls !== 'credential').map(e => e.k);
    expect(leaks).toEqual([]);
  });
  it('classes a string key named for an account, login, email or pass as a credential, whatever row edits it', () => {
    const row = { comp: 'ListSetting' };
    for (const k of ['invite_mobilizon_email', 'bluesky_account', 'sync_login', 'wifi_pass', 'ftp_passcode', 'smtp_pw', 'git_pat']) expect(classify(k, 'string', row).cls, k).toBe('credential');
    for (const k of ['passage_style', 'patience', 'compass_mode']) expect(classify(k, 'string', row).cls, k).toBe('yours');
    expect(classify('email_enabled', 'boolean', row).cls).toBe('yours');
    const leaks = catalog.filter(e => (e.t === 'string' || e.t === 'stringSet') && /(?:^|_)(?:account|login|email|pass|passcode|pw|pat)(?:_|$)/.test(e.k) && map[e.k] && map[e.k].cls !== 'credential').map(e => e.k);
    expect(leaks).toEqual([]);
  });
  it('covers every catalogue key in the map or the unmapped list', () => {
    const missing = catalog.filter(c => !map[c.k] && !unmapped.includes(c.k));
    expect(missing).toEqual([]);
    expect(catalog.filter(c => map[c.k] && unmapped.includes(c.k))).toEqual([]);
  });
  it('gives credentials no help text', () => {
    const creds = Object.values(map).filter(e => e.cls === 'credential');
    expect(creds.length).toBeGreaterThan(0);
    for (const e of creds) { expect(e.help).toBeUndefined(); expect(e.description).toBeUndefined(); }
  });
  it('gives every override a reason', () => {
    for (const [k, e] of Object.entries(map)) if (e.via === 'override') expect(overrides[k]?.reason?.length).toBeGreaterThan(0);
    for (const o of Object.values(overrides)) expect(o.reason?.length).toBeGreaterThan(0);
  });
  it('keeps the map sorted and gives every entry a class and evidence', () => {
    const keys = Object.keys(map);
    expect(keys).toEqual([...keys].sort((a, b) => (a < b ? -1 : 1)));
    for (const e of Object.values(map)) { expect(['yours', 'internal', 'credential']).toContain(e.cls); expect(e.basis.length).toBeGreaterThan(0); }
    for (const e of Object.values(map)) if (e.cls === 'internal') expect(e.res).toBeUndefined();
  });
  it('reports coverage on the first line of the report body', () => {
    expect(report).toMatch(/^Coverage of yours to set: \d+\.\d%/m);
  });
  it('builds the same bytes from the same input, sorted by key', () => {
    const input = () => ({
      catalog: [{ k: 'b_two', t: 'boolean' }, { k: 'a_one', t: 'int' }, { k: 'c_token', t: 'string' }],
      traces: new Map([['a_one', { basis: ['x.kt:1'] }], ['b_two', { basis: ['x.kt:2'] }], ['c_token', { basis: ['x.kt:3'] }]]),
      matches: new Map([['b_two', { row: { res: 'two_title', comp: 'ToggleSetting', at: 'a.kt:9' } }]]),
      links: [{ name: 'two_title', title: 'Two', route: 'r', screens: ['S'], screen: false }],
      since: { settings: {}, routes: { r: '0.5.3' } }, strs: new Map(), pages: [], overrides: {}, rowRes: new Set(['two_title']), internalUse: () => null,
    });
    const a = JSON.stringify(build(input()));
    expect(JSON.stringify(build(input()))).toBe(a);
    const { map: m, unmapped: u } = build(input());
    expect(Object.keys(m)).toEqual(['b_two', 'c_token']);
    expect(m.b_two).toMatchObject({ cls: 'yours', title: 'Two', path: ['S', 'Two'], since: '0.5.3' });
    expect(m.c_token.cls).toBe('credential');
    expect(u.map((x: { k: string }) => x.k)).toEqual(['a_one']);
  });
});
