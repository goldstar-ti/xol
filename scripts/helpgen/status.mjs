// Per area counts by status, refusals, errors, in flight, and the ledger total.
import { areas } from './areas.mjs';
import { usd } from './estimate.mjs';
import { total } from './ledger.mjs';
import { inflight, loadEntries, loadRun } from './runs.mjs';

export function status(ctx, o) {
  const list = o.area ? [o.area] : Object.keys(areas(ctx.repo));
  for (const area of list) {
    const entries = Object.values(loadEntries(ctx.work, area)), run = loadRun(ctx.work, area), spent = total(ctx.work, area);
    if (!entries.length && !run.batches.length && !spent) continue;
    const by = {};
    for (const e of entries) by[e.status] = (by[e.status] ?? 0) + 1;
    const counts = Object.entries(by).map(([k, n]) => `${n} ${k}`).join(', ') || 'no entries';
    ctx.log(`${area}: ${counts}; ${Object.keys(run.refused).length} refused, ${Object.keys(run.errors).length} errors, ${inflight(run).size} in flight; spend ${usd(spent)}${run.budget ? ` of ${usd(run.budget)}` : ''}.`);
    if (run.stopped) ctx.log(`${area}: the budget was reached, so nothing further is submitted.`);
  }
  ctx.log(`Ledger total ${usd(total(ctx.work))}.`);
  return 0;
}
