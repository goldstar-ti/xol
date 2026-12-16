import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { main } from '../scripts/helpgen/main.mjs';
// @ts-expect-error a plain script with no types
import { ids } from '../scripts/helpgen/send.mjs';
// @ts-expect-error a plain script with no types
import { writerRequest } from '../scripts/helpgen/request.mjs';

const repo = join(__dirname, '..');
let work: string, created: number;
const client = { messages: { countTokens: async () => ({ input_tokens: 1000 }), batches: { create: async () => ({ id: `b${created++}` }) } } };
const send = (id: string) => main(['send', '--area', 'keys', '--changed', '--only', id, '--budget', '5'], { repo, work, log: () => {}, getClient: async () => client }) as Promise<number>;

beforeEach(() => { work = mkdtempSync(join(tmpdir(), 'sendchg-')); created = 0; mkdirSync(join(work, 'src/schema/help'), { recursive: true }); });
afterEach(() => rmSync(work, { recursive: true, force: true }));

describe('helpgen send --changed', () => {
  it('re-sends a stale entry marked manual changed even when its source hash is unchanged', async () => {
    const id = ids({ repo }, { area: 'keys' })[0] as string, sourceHash = writerRequest({ repo, work }, id).sourceHash;
    const put = (e: object) => writeFileSync(join(work, 'src/schema/help/keys.json'), JSON.stringify({ [id]: { id, sourceHash, ...e } }));
    put({ status: 'approved' });
    await send(id);
    expect(created).toBe(0);
    put({ status: 'stale', reasons: ['manual changed'] });
    expect(await send(id)).toBe(0);
    expect(created).toBe(1);
  });
});
