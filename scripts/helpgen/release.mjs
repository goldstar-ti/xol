// `release <area>`: marks an area released when its entries are ready. Spends nothing and needs no sign-in.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sample } from '../../src/lib/sample.ts';
import { areas, ORDER } from './areas.mjs';
import { CliError } from './cli.mjs';
import { loadEntries } from './runs.mjs';

const file = work => join(work, 'src', 'schema', 'help', 'releases.json');
export const loadReleases = work => existsSync(file(work)) ? JSON.parse(readFileSync(file(work), 'utf8')) : {};

export function release(ctx, o) {
  if (!ORDER.includes(o.area)) throw new CliError(`Unknown area ${o.area ?? '(none)'}. Areas: ${ORDER.join(', ')}. Run: npm run helpgen -- release <area>.`);
  const entries = loadEntries(ctx.work, o.area), all = Object.values(entries);
  if (!all.length) throw new CliError(`Nothing to release: src/schema/help/${o.area}.json has no entries. Run send and collect for ${o.area} first.`, 1);
  const ids = areas(ctx.repo)[o.area], absent = ids.filter(id => !entries[id]).length;
  if (absent) throw new CliError(`${absent} of ${ids.length} ${o.area} entries are not written yet. Run send and collect for ${o.area}.`, 1);
  const bad = all.filter(e => ['flagged', 'refused', 'stale'].includes(e.status)), good = e => ['approved', 'edited'].includes(e.status);
  const pick = sample(ids, o.area), done = pick.filter(id => good(entries[id])).length, short = pick.length - done;
  const missing = [bad.length && `${bad.length} flagged, refused or stale ${bad.length === 1 ? 'entry is' : 'entries are'} left to settle`, short && `${short} more sample ${short === 1 ? 'entry needs' : 'entries need'} approving`].filter(Boolean);
  if (missing.length) throw new CliError(`${o.area} is not ready: ${missing.join(', and ')}. Review them in the Help review card, export the notes, run npm run helpgen -- apply <notes>, then release ${o.area} again.`, 1);
  const at = new Date().toISOString();
  mkdirSync(join(ctx.work, 'src', 'schema', 'help'), { recursive: true });
  writeFileSync(file(ctx.work), `${JSON.stringify({ ...loadReleases(ctx.work), [o.area]: at }, null, 1)}\n`);
  ctx.log(`Released ${o.area}: ${done} of ${pick.length} sample entries approved, ${ids.length} entries in all, none flagged.`);
  return 0;
}
