import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { main } from '../scripts/helpgen/main.mjs';

const repo = join(__dirname, '..');
const USAGE = { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 50, cache_creation_input_tokens: 0 };
const ENTRY = { title: 'T', kind: 'key', summary: 'S', tryIt: 'Try it.', values: [], options: [], onOff: null, technical: 'Stored.', depends: [], affects: [], confirmed: false, basis: 'Thin.' };
const msg = (params: any) => ({ stop_reason: 'end_turn', usage: USAGE, content: [{ type: 'text', text: JSON.stringify(params.output_config.format.schema.required.includes('verdict') ? { verdict: 'ok', reasons: [] } : ENTRY) }] });

function mock(refuseFirst = false) {
  const batches = new Map<string, any[]>(), created: string[] = [];
  const client = { messages: {
    countTokens: async () => ({ input_tokens: 1000 }),
    batches: {
      create: async ({ requests }: { requests: any[] }) => { const id = `batch${batches.size}`; batches.set(id, requests); created.push(id); return { id }; },
      retrieve: async () => ({ processing_status: 'ended' }),
      results: async (id: string) => (async function* () {
        for (const r of batches.get(id)!) yield { custom_id: r.custom_id, result: { type: 'succeeded', message: refuseFirst && id === 'batch0' ? { ...msg(r.params), stop_reason: 'refusal' } : msg(r.params) } };
      })(),
    },
  } };
  return { client, created };
}

let work: string, out: string[];
const run = (client: unknown, ...argv: string[]) => main(argv, { repo, work, log: (s: string) => out.push(s), getClient: async () => client }) as Promise<number>;
const runPath = () => join(work, '.helpgen/runs/keys.json'), helpPath = () => join(work, 'src/schema/help/keys.json');
const runFile = () => JSON.parse(readFileSync(runPath(), 'utf8'));
const ledger = () => readFileSync(join(work, '.helpgen/ledger.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const send = (c: unknown, only: string, ...more: string[]) => run(c, 'send', '--area', 'keys', '--budget', '50', '--only', only, ...more);

beforeEach(() => { work = mkdtempSync(join(tmpdir(), 'helpgen-')); out = []; vi.stubGlobal('fetch', () => { throw new Error('The network was reached.'); }); });
afterEach(() => { rmSync(work, { recursive: true, force: true }); vi.unstubAllGlobals(); });

describe('helpgen budget', () => {
  it('counts a batch in flight as spent, so two sends in a row cannot pass the budget together', async () => {
    const m = mock(), go = (only: string) => run(m.client, 'send', '--area', 'keys', '--budget', '0.06', '--only', only);
    expect(await go('key:label')).toBe(0);
    expect(runFile().batches[0].estimate).toBeGreaterThan(0);
    expect(await go('key:output')).toBe(1);
    expect(m.created).toHaveLength(1);
    expect(out.join('\n')).toContain('already spent or committed');
  });
  it('checks the worst case, not the expected figure', async () => {
    const m = mock();
    expect(await run(m.client, 'send', '--area', 'keys', '--budget', '0.06', '--only', 'key:label,key:output')).toBe(1);
    expect(m.created).toEqual([]);
    expect(out.join('\n')).toMatch(/Worst case \$0\.0[78]/);
    expect(await run(m.client, 'send', '--area', 'keys', '--budget', '0.09', '--only', 'key:label,key:output')).toBe(0);
  });
});

describe('helpgen collect', () => {
  it('writes the ledger once per batch and custom id, however often the results are collected', async () => {
    const m = mock();
    await send(m.client, 'key:label,key:output');
    await run(m.client, 'collect', '--area', 'keys');
    await run(m.client, 'collect', '--area', 'keys');
    const before = ledger();
    const r = runFile(); r.batches.forEach((b: { collected: boolean }) => { b.collected = false; }); writeFileSync(runPath(), JSON.stringify(r));
    await run(m.client, 'collect', '--area', 'keys');
    expect(ledger()).toHaveLength(before.length);
    expect(ledger().reduce((s, x) => s + x.usd, 0)).toBeCloseTo(before.reduce((s, x) => s + x.usd, 0), 12);
  });
  it('clears a refusal when a later writer result succeeds', async () => {
    const m = mock(true);
    await send(m.client, 'key:label');
    await run(m.client, 'collect', '--area', 'keys');
    expect(Object.keys(runFile().refused)).toEqual(['key:label']);
    await send(m.client, 'key:label');
    await run(m.client, 'collect', '--area', 'keys');
    expect(runFile().refused).toEqual({});
  });
  it('keeps an approved entry as previous and marks the new text stale', async () => {
    const m = mock();
    await send(m.client, 'key:label');
    await run(m.client, 'collect', '--area', 'keys');
    await run(m.client, 'collect', '--area', 'keys');
    const h = JSON.parse(readFileSync(helpPath(), 'utf8'));
    h['key:label'] = { ...h['key:label'], summary: 'Mine', status: 'approved', sourceHash: 'old' };
    writeFileSync(helpPath(), JSON.stringify(h));
    await send(m.client, 'key:label', '--changed');
    await run(m.client, 'collect', '--area', 'keys');
    const e = JSON.parse(readFileSync(helpPath(), 'utf8'))['key:label'];
    expect([e.status, e.summary, e.previous.summary, e.previous.status]).toEqual(['stale', 'S', 'Mine', 'approved']);
  });
});

describe('helpgen apply', () => {
  it('skips an area with no help file and refuses an odd area name', async () => {
    const file = join(work, 'notes.json'), note = (area: string) => ({ area, id: 'x', sourceHash: 'h', approve: true });
    writeFileSync(file, JSON.stringify({ format: 'xol-help-notes', entries: [note('sample'), note('../evil')] }));
    mkdirSync(join(work, 'src/schema/help'), { recursive: true });
    expect(await run(mock().client, 'apply', file)).toBe(0);
    expect(existsSync(join(work, 'src/schema/help/sample.json'))).toBe(false);
    expect(existsSync(join(work, 'src/schema/evil.json'))).toBe(false);
    expect(out.join('\n')).toContain('Applied 0 of 2');
  });
});
