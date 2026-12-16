import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { main } from '../scripts/helpgen/main.mjs';

let work: string, out: string[];
const run = (...argv: string[]) => main(argv, { repo: join(__dirname, '..'), work, log: (s: string) => out.push(s), getClient: async () => { throw new Error('A client was made.'); } }) as Promise<number>;
const read = (area: string) => JSON.parse(readFileSync(join(work, 'src/schema/help', `${area}.json`), 'utf8'));
const entry = (id: string, page: string, status = 'approved') => ({ id, status, manual: [{ page }], reasons: ['old'] });

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'mark-')); out = [];
  mkdirSync(join(work, 'src/schema/help'), { recursive: true }); mkdirSync(join(work, 'manual'));
  writeFileSync(join(work, 'manual/changes.json'), JSON.stringify({ pages: { added: ['new/page'], changed: ['a/b'], removed: ['gone/c'] } }));
  writeFileSync(join(work, 'src/schema/help/keys.json'), JSON.stringify({ x: entry('x', 'a/b'), y: entry('y', 'other/page'), z: entry('z', 'gone/c', 'draft'), n: entry('n', 'new/page') }));
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

describe('helpgen mark-changed', () => {
  it('marks entries on an added, changed or removed page stale with the reason and leaves the rest', async () => {
    expect(await run('mark-changed')).toBe(0);
    const k = read('keys');
    expect(k.x).toMatchObject({ status: 'stale', reasons: ['old', 'manual changed'] });
    expect(k.z.status).toBe('stale');
    expect(k.y).toEqual(entry('y', 'other/page'));
    expect(k.n.status).toBe('stale');
    expect(out.join('\n')).toMatch(/Marked 3 entries stale.*x, z, n/);
  });
  it('is idempotent and spends nothing (no client is made)', async () => {
    await run('mark-changed');
    const once = read('keys');
    expect(await run('mark-changed')).toBe(0);
    expect(read('keys')).toEqual(once);
    expect(out.at(-1)).toMatch(/Marked 0 entries/);
  });
  it('does nothing without a changes file', async () => {
    rmSync(join(work, 'manual/changes.json'));
    expect(await run('mark-changed')).toBe(0);
    expect(read('keys').x.status).toBe('approved');
  });
});
