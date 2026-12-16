import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { main } from '../scripts/helpgen/main.mjs';
// @ts-expect-error a plain script with no types
import { cost } from '../scripts/helpgen/prices.mjs';

const repo = join(__dirname, '..');
const USAGE = { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 50, cache_creation_input_tokens: 0 };
const ENTRY = { title: 'T', kind: 'key', summary: 'S', tryIt: 'Try it.', values: [], options: [], onOff: null, technical: 'Stored.', depends: [], affects: [], confirmed: false, basis: 'Thin.' };
type Msg = { stop_reason: string; stop_details?: { category: string }; content: { type: string; text: string }[]; usage: typeof USAGE };
type Reply = (custom: string, params: any, id: string) => Msg;

const ok = (usage = USAGE): Msg => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{}' }], usage });
const answer = (params: any, usage = USAGE): Msg => {
  const checker = params.output_config.format.schema.required.includes('verdict');
  return { ...ok(usage), content: [{ type: 'text', text: JSON.stringify(checker ? { verdict: 'ok', reasons: [] } : ENTRY) }] };
};

function mock(reply: Reply = (_c, p) => answer(p)) {
  const batches = new Map<string, any[]>(), created: string[] = [];
  const client = { messages: {
    countTokens: async () => ({ input_tokens: 1000 }),
    batches: {
      create: async ({ requests }: { requests: any[] }) => { const id = `batch${batches.size}`; batches.set(id, requests); created.push(id); return { id }; },
      retrieve: async () => ({ processing_status: 'ended' }),
      results: async (id: string) => (async function* () {
        for (const r of batches.get(id)!) yield { custom_id: r.custom_id, result: { type: 'succeeded', message: reply(r.custom_id, r.params, id) } };
      })(),
    },
  } };
  return { client, created, batches };
}

let work: string, out: string[];
const ctx = (client: unknown) => ({ repo, work, log: (s: string) => out.push(s), getClient: async () => client });
const run = (client: unknown, ...argv: string[]) => main(argv, ctx(client)) as Promise<number>;
const help = () => JSON.parse(readFileSync(join(work, 'src/schema/help/keys.json'), 'utf8'));
const runFile = () => JSON.parse(readFileSync(join(work, '.helpgen/runs/keys.json'), 'utf8'));

beforeEach(() => { work = mkdtempSync(join(tmpdir(), 'helpgen-')); out = []; vi.stubGlobal('fetch', () => { throw new Error('The network was reached.'); }); });
afterEach(() => { rmSync(work, { recursive: true, force: true }); vi.unstubAllGlobals(); });

describe('helpgen send', () => {
  it('refuses an estimate over the budget and submits nothing', async () => {
    const m = mock();
    expect(await run(m.client, 'send', '--area', 'keys', '--budget', '0.0001')).toBe(1);
    expect(m.created).toEqual([]);
    expect(out.join('\n')).toMatch(/Refused[\s\S]*Budget \$0\.00/);
  });

  it('exits non-zero without --budget, in process and as a command', async () => {
    const m = mock();
    expect(await run(m.client, 'send', '--area', 'keys')).toBe(2);
    expect(m.created).toEqual([]);
    const r = spawnSync('node', ['scripts/helpgen.mjs', 'send', '--area', 'keys'], { cwd: repo, encoding: 'utf8' });
    expect(r.status).not.toBe(0);
    expect(r.stdout).toContain('--budget');
  });

  it('skips finished and in-flight entries on a second send', async () => {
    const m = mock();
    expect(await run(m.client, 'send', '--area', 'keys', '--budget', '50', '--only', 'key:label,key:output')).toBe(0);
    expect(await run(m.client, 'send', '--area', 'keys', '--budget', '50')).toBe(0);
    expect(runFile().batches[1].ids).toHaveLength(43);
    expect(runFile().batches[1].ids).not.toContain('key:label');
    await run(m.client, 'collect', '--area', 'keys');
    expect(Object.keys(help())).toHaveLength(45);
    out = [];
    expect(await run(m.client, 'send', '--area', 'keys', '--budget', '50')).toBe(0);
    expect(out.join('\n')).toContain('Nothing to send');
  });

  it('records a refusal and writes no entry for it', async () => {
    const m = mock((c, p, id) => c === 'w0' && id === 'batch0' ? { ...ok(), stop_reason: 'refusal', stop_details: { category: 'cyber' } } : answer(p));
    await run(m.client, 'send', '--area', 'keys', '--budget', '50', '--only', 'key:label,key:output');
    await run(m.client, 'collect', '--area', 'keys');
    expect(runFile().refused['key:label']).toEqual({ category: 'cyber', kind: 'writer' });
    expect(Object.keys(help())).toEqual(['key:output']);
  });

  it('writes drafts, then marks them checked from the checker batch, and the ledger matches the usages', async () => {
    const m = mock();
    await run(m.client, 'send', '--area', 'keys', '--budget', '50', '--only', 'key:label,key:output');
    await run(m.client, 'collect', '--area', 'keys');
    expect(help()['key:label'].status).toBe('draft');
    await run(m.client, 'collect', '--area', 'keys');
    expect(help()['key:label'].status).toBe('checked');
    const rows = readFileSync(join(work, '.helpgen/ledger.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
    expect(rows).toHaveLength(4);
    expect(rows.reduce((s, r) => s + r.usd, 0)).toBeCloseTo(4 * cost('claude-opus-5-5', USAGE), 9);
    await run(m.client, 'status', '--area', 'keys');
    expect(out.join('\n')).toMatch(/keys: 2 checked/);
  });

  it('stops submitting when actual spend reaches the budget', async () => {
    const big = { ...USAGE, output_tokens: 2_000_000 };
    const m = mock((_c, p) => answer(p, big));
    await run(m.client, 'send', '--area', 'keys', '--budget', '5', '--only', 'key:label,key:output');
    await run(m.client, 'collect', '--area', 'keys');
    expect(m.created).toHaveLength(1);
    expect(runFile().stopped).toBe(true);
    out = [];
    await run(m.client, 'status', '--area', 'keys');
    expect(out.join('\n')).toContain('budget was reached');
    expect(await run(m.client, 'send', '--area', 'keys', '--budget', '5')).toBe(1);
    expect(m.created).toHaveLength(1);
  });

  it('never reaches the network and writes nothing outside the work folder', async () => {
    const m = mock();
    await run(m.client, 'send', '--area', 'keys', '--budget', '50', '--only', 'key:label');
    expect(existsSync(join(work, '.helpgen/runs/keys.json'))).toBe(true);
  });
});

describe('helpgen send release gate', () => {
  const release = (...areas: string[]) => {
    mkdirSync(join(work, 'src/schema/help'), { recursive: true });
    writeFileSync(join(work, 'src/schema/help/releases.json'), JSON.stringify(Object.fromEntries(areas.map(a => [a, '2026-12-16T00:00:00.000Z']))));
  };
  it('refuses look while keys, actions or cards is unreleased, before any client is made', async () => {
    let made = 0;
    const c = { repo, work, log: (s: string) => out.push(s), getClient: async () => { made++; return mock().client; } };
    expect(await main(['send', '--area', 'look', '--budget', '50'], c)).toBe(2);
    expect(out.join('\n')).toContain('Release the keys area first: npm run helpgen -- release keys.');
    release('keys', 'actions');
    out = [];
    expect(await main(['send', '--area', 'look', '--budget', '50'], c)).toBe(2);
    expect(out.join('\n')).toContain('Release the cards area first');
    expect(made).toBe(0);
  });
  it('accepts look once keys, actions and cards are released', async () => {
    release('keys', 'actions', 'cards');
    const m = mock();
    expect(await run(m.client, 'send', '--area', 'look', '--budget', '500', '--only', 'setting:auto_theme_enabled')).toBe(0);
    expect(m.created).toHaveLength(1);
  });
});
