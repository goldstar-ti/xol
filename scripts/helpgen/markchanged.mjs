// `mark-changed`: entries whose manual page changed in the last sync become stale. Spends nothing and needs no sign-in.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ORDER } from './areas.mjs';
import { loadEntries, saveEntries } from './runs.mjs';

const REASON = 'manual changed';

export function changedPages(work) {
  const f = join(work, 'manual', 'changes.json');
  if (!existsSync(f)) return new Set();
  const { pages = {} } = JSON.parse(readFileSync(f, 'utf8'));
  return new Set([...(pages.added ?? []), ...(pages.changed ?? []), ...(pages.removed ?? [])].map(p => typeof p === 'string' ? p : p.path));
}

export function markChanged(ctx) {
  const pages = changedPages(ctx.work), marked = [];
  for (const area of ORDER) {
    const entries = loadEntries(ctx.work, area);
    let dirty = false;
    for (const e of Object.values(entries)) {
      if (!e.manual?.some(m => pages.has(m.page)) || (e.status === 'stale' && e.reasons?.includes(REASON))) continue;
      Object.assign(e, { status: 'stale', reasons: [...new Set([...(e.reasons ?? []), REASON])] });
      marked.push(e.id); dirty = true;
    }
    if (dirty) saveEntries(ctx.work, area, entries);
  }
  ctx.log(marked.length ? `Marked ${marked.length} ${marked.length === 1 ? 'entry' : 'entries'} stale (manual changed): ${marked.join(', ')}.` : `Marked 0 entries stale: no entry names a changed page (${pages.size} changed).`);
  return 0;
}
