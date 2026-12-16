// Submits the writer batch. Refuses over budget, skips entries already written or in flight, and records the batch for collect.
import { areas, ORDER } from './areas.mjs';
import { CliError } from './cli.mjs';
import { estimate, summary, usd } from './estimate.mjs';
import { total } from './ledger.mjs';
import { loadReleases } from './release.mjs';
import { writerRequest } from './request.mjs';
import { inflight, loadEntries, pending, loadRun, saveRun } from './runs.mjs';

export function ids(ctx, o) {
  const all = areas(ctx.repo)[o.area];
  if (!all) throw new CliError(`Unknown area ${o.area ?? '(none)'}. Areas: ${Object.keys(areas(ctx.repo)).join(', ')}.`);
  const bad = (o.only ?? []).filter(id => !all.includes(id));
  if (bad.length) throw new CliError(`Not in area ${o.area}: ${bad.join(', ')}.`);
  return o.only ?? all;
}

export async function send(ctx, o) {
  const want = ids(ctx, o), open = ORDER.slice(0, ORDER.indexOf(o.area)).find(a => !loadReleases(ctx.work)[a]);
  if (open) throw new CliError(`Release the ${open} area first: npm run helpgen -- release ${open}.`);
  const run = loadRun(ctx.work, o.area), entries = loadEntries(ctx.work, o.area), fly = inflight(run), spent = total(ctx.work, o.area) + pending(run);
  run.budget = o.budget;
  if (spent >= o.budget) {
    run.stopped = true; saveRun(ctx.work, run);
    ctx.log(`Spend so far ${usd(spent)}, with batches in flight, has reached the budget ${usd(o.budget)}. Nothing was submitted.`);
    return 1;
  }
  const reqs = want.filter(id => !fly.has(id)).map(id => writerRequest(ctx, id))
    .filter(r => (!entries[r.id] || (o.changed && (entries[r.id].sourceHash !== r.sourceHash || (entries[r.id].status === 'stale' && entries[r.id].reasons?.includes('manual changed'))))) && !(run.refused[r.id] && !o.only));
  if (!reqs.length) { ctx.log('Nothing to send: every entry is written or in flight.'); return 0; }
  const client = await ctx.getClient(), est = await estimate({ ...ctx, client }, reqs);
  if (est.worst > o.budget - spent) {
    ctx.log(`Refused. ${summary(o.area, est)}\nBudget ${usd(o.budget)}, already spent or committed ${usd(spent)}. Nothing was submitted.`);
    return 1;
  }
  const batch = await client.messages.batches.create({ requests: reqs.map((r, i) => ({ custom_id: `w${i}`, params: r.params })) });
  run.stopped = false;
  run.batches.push({ id: batch.id, kind: 'writer', model: reqs[0].params.model, ids: reqs.map(r => r.id), collected: false, estimate: est.worstWriter, checker: est.worstChecker });
  saveRun(ctx.work, run);
  ctx.log(`Submitted writer batch ${batch.id} for ${reqs.length} entries. Worst-case estimate ${usd(est.worst)}. Run collect when it ends.`);
  return 0;
}
