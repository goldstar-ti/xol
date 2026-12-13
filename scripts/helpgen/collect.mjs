// Fetches finished batches, writes drafts, records refusals and errors, then submits the checker batch for unchecked drafts.
import { CliError } from './cli.mjs';
import { usd } from './estimate.mjs';
import { record, total } from './ledger.mjs';
import { checkerRequest, writerRequest } from './request.mjs';
import { inflight, loadEntries, loadRun, saveEntries, saveRun } from './runs.mjs';

function apply(ctx, run, entries, b, id, msg) {
  if (msg.stop_reason === 'refusal') {
    run.refused[id] = { category: msg.stop_details?.category ?? null, kind: b.kind };
    if (b.kind === 'checker' && entries[id]) entries[id].status = 'refused';
    return;
  }
  const block = msg.stop_reason === 'end_turn' && msg.content.find(c => c.type === 'text');
  let out;
  try { out = JSON.parse(block.text); } catch { run.errors[id] = `Unreadable ${b.kind} reply (stop reason ${msg.stop_reason}).`; return; }
  delete run.errors[id]; delete run.refused[id];
  if (b.kind === 'writer') {
    const { meta, sourceHash } = writerRequest(ctx, id), { onOff, ...rest } = out;
    const kept = ['approved', 'edited', 'stale'].includes(entries[id]?.status), { previous, ...was } = entries[id] ?? {};
    entries[id] = { id, ...rest, ...(onOff ? { onOff } : {}), ...meta, shots: [], status: kept ? 'stale' : 'draft', sourceHash, ...(kept && { previous: previous ?? was }) };
  } else if (entries[id]) {
    entries[id].status = out.verdict === 'ok' ? 'checked' : 'flagged';
    entries[id].reasons = out.reasons;
  }
}

export async function collect(ctx, o) {
  if (!o.area) throw new CliError('collect needs --area <area>.');
  const client = await ctx.getClient(), run = loadRun(ctx.work, o.area), entries = loadEntries(ctx.work, o.area);
  let checkerEst = 0;
  for (const b of run.batches.filter(x => !x.collected)) {
    if ((await client.messages.batches.retrieve(b.id)).processing_status !== 'ended') { ctx.log(`Batch ${b.id} is still running.`); continue; }
    for await (const r of await client.messages.batches.results(b.id)) {
      const id = b.ids[Number(r.custom_id.slice(1))];
      if (r.result.type !== 'succeeded') { run.errors[id] = `${b.kind} batch result: ${r.result.type}.`; continue; }
      record(ctx.work, { area: o.area, id, batchId: b.id, custom: r.custom_id, model: b.model, kind: b.kind, usage: r.result.message.usage });
      apply(ctx, run, entries, b, id, r.result.message);
    }
    b.collected = true;
    checkerEst += b.checker ?? 0;
  }
  saveEntries(ctx.work, o.area, entries);
  const spent = total(ctx.work, o.area), pending = inflight(run, 'checker');
  const drafts = Object.values(entries).filter(e => e.status === 'draft' && !pending.has(e.id) && !run.refused[e.id]).map(e => e.id);
  if (drafts.length && run.budget && spent >= run.budget) {
    run.stopped = true;
    ctx.log(`Spend ${usd(spent)} has reached the budget ${usd(run.budget)}. The checker batch was not submitted.`);
  } else if (drafts.length) {
    const reqs = drafts.map(id => checkerRequest(ctx, id, entries[id]));
    const batch = await client.messages.batches.create({ requests: reqs.map((r, i) => ({ custom_id: `c${i}`, params: r.params })) });
    run.batches.push({ id: batch.id, kind: 'checker', model: reqs[0].params.model, ids: drafts, collected: false, estimate: checkerEst });
    ctx.log(`Submitted checker batch ${batch.id} for ${drafts.length} entries.`);
  }
  saveRun(ctx.work, run);
  ctx.log(`Collected. Spend so far ${usd(spent)}.`);
  return 0;
}
