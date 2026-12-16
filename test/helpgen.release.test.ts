import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error a plain script with no types
import { main } from '../scripts/helpgen/main.mjs';
// @ts-expect-error a plain script with no types
import { areas } from '../scripts/helpgen/areas.mjs';

let work: string, out: string[];
const run = (...argv: string[]) => main(argv, { repo: join(__dirname, '..'), work, log: (s: string) => out.push(s), getClient: async () => { throw new Error('A client was made.'); } }) as Promise<number>;
const ids = (area: string): string[] => areas(join(__dirname, '..'))[area];
const write = (area: string, status: (i: number) => string, n = Infinity) => writeFileSync(join(work, 'src/schema/help', `${area}.json`),
  JSON.stringify(Object.fromEntries(ids(area).slice(0, n).map((id, i) => [id, { id, status: status(i) }]))));
const releases = () => JSON.parse(readFileSync(join(work, 'src/schema/help/releases.json'), 'utf8'));

beforeEach(() => { work = mkdtempSync(join(tmpdir(), 'release-')); out = []; mkdirSync(join(work, 'src/schema/help'), { recursive: true }); writeFileSync(join(work, 'src/schema/help/releases.json'), '{}'); });
afterEach(() => rmSync(work, { recursive: true, force: true }));

describe('helpgen release', () => {
  it('refuses an unknown area and an area with no file, changing nothing', async () => {
    expect(await run('release', 'nope')).toBe(2);
    expect(await run('release', 'keys')).toBe(1);
    expect(out.join('\n')).toMatch(/Unknown area nope/);
    expect(out.join('\n')).toMatch(/keys\.json has no entries/);
    expect(releases()).toEqual({});
  });
  it('refuses while entries are flagged, naming how many', async () => {
    write('keys', i => i < 2 ? 'flagged' : 'approved');
    expect(await run('release', 'keys')).toBe(1);
    expect(out.join('\n')).toMatch(/2 flagged, refused or stale entries are left/);
    expect(releases()).toEqual({});
  });
  it('refuses while the review sample is not approved, naming how many more', async () => {
    write('keys', () => 'checked');
    expect(await run('release', 'keys')).toBe(1);
    expect(out.join('\n')).toMatch(/30 more sample entries need approving/);
    expect(releases()).toEqual({});
  });
  it('releases a ready area and records an ISO date', async () => {
    write('keys', i => i % 2 ? 'edited' : 'approved');
    expect(await run('release', 'keys')).toBe(0);
    expect(releases().keys).toMatch(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/);
    expect(out.join('\n')).toMatch(/30 of 30 sample entries approved/);
  });
  it('refuses a partly written area, naming how many entries are missing', async () => {
    write('keys', () => 'approved', 5);
    expect(await run('release', 'keys')).toBe(1);
    expect(out.join('\n')).toMatch(new RegExp(`${ids('keys').length - 5} of ${ids('keys').length} keys entries are not written yet. Run send and collect for keys`));
    expect(releases()).toEqual({});
  });
});
