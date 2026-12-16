// merge and status: read the agents' .out.json answers, validate them, and apply them to the entries file like collect.mjs does.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkerRequest, writerRequest } from '../helpgen/request.mjs';
import { loadEntries, saveEntries } from '../helpgen/runs.mjs';
import { outPath } from './brief.mjs';
import { areaIds, planDir, sha } from './prep.mjs';
import { validate } from './validate.mjs';

const read = f => JSON.parse(readFileSync(f, 'utf8'));
const META = ['approved', 'edited', 'stale'];

export function summary(ctx, a, entries) {
  const by = {};
  for (const e of Object.values(entries)) by[e.status] = (by[e.status] ?? 0) + 1;
  const left = areaIds(ctx, a).filter(id => !entries[id]).length;
  ctx.log(`${a}: ${Object.entries(by).map(([k, n]) => `${n} ${k}`).join(', ') || 'no entries'}; ${left} still unwritten.`);
}

function writer(ctx, entries, it, out) {
  const { meta, sourceHash } = writerRequest(ctx, it.id), { onOff, ...rest } = out, id = it.id;
  const kept = META.includes(entries[id]?.status), { previous, ...was } = entries[id] ?? {};
  entries[id] = { id, ...rest, ...(onOff ? { onOff } : {}), ...meta, shots: [], status: kept ? 'stale' : 'draft', sourceHash, ...(kept && { previous: previous ?? was }) };
}

// Returns a reason to report, 'skip' for a silent skip, or undefined once the item is applied.
function item(ctx, kind, entries, it, answer, tally) {
  const id = it.id, e = entries[id];
  if (kind === 'writer') {
    if (writerRequest(ctx, id).sourceHash !== it.sourceHash) return 'source changed';
    if (e?.sourceHash === it.sourceHash) { tally.applied++; return 'skip'; }
  } else {
    if (!e) return 'no entry to check';
    if (['checked', 'flagged'].includes(e.status)) return 'skip';
    if (e.status !== 'draft') return `entry is ${e.status}, not draft`;
    if (e.sourceHash !== it.sourceHash) return 'source changed';
    if (sha(checkerRequest(ctx, id, e).params.messages[0].content) !== it.entryHash) return 'the draft changed since it was checked';
  }
  if (answer === undefined) return 'no answer';
  if (answer.error) return answer.error;
  const errs = validate(it.schema, answer.value, '$');
  if (errs.length) return `invalid: ${errs.slice(0, 3).join('; ')}`;
  if (kind === 'writer') writer(ctx, entries, it, answer.value);
  else Object.assign(e, { status: answer.value.verdict === 'ok' ? 'checked' : 'flagged', reasons: answer.value.reasons });
}

export function merge(ctx, o) {
  const dir = planDir(ctx, o.area), entries = loadEntries(ctx.work, o.area), failed = [], tally = { applied: 0 };
  const files = existsSync(dir) ? readdirSync(dir).filter(f => /^(writer|checker)-\d+\.json$/.test(f)) : [];
  const num = f => Number(f.match(/\d+/)[0]);
  files.sort((x, y) => (x.startsWith('writer') ? 0 : 1) - (y.startsWith('writer') ? 0 : 1) || num(x) - num(y));
  for (const file of files) {
    const plan = read(join(dir, file)), out = outPath(join(dir, file));
    let outs, error;
    if (!existsSync(out)) outs = {};
    else try { outs = read(out); } catch (e) { outs = {}; error = `unparseable out file: ${e.message}`; }
    for (const it of plan.items) {
      const a = it.id in outs ? { value: outs[it.id] } : error ? { error } : undefined;
      const reason = item(ctx, plan.kind, entries, it, a, tally);
      if (reason && reason !== 'skip') failed.push({ kind: plan.kind, file, id: it.id, reason });
    }
  }
  saveEntries(ctx.work, o.area, entries);
  if (tally.applied) ctx.log(`${tally.applied} writer items were already applied.`);
  summary(ctx, o.area, entries);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'failed.json'), `${JSON.stringify(failed, null, 1)}\n`);
  for (const f of failed) ctx.log(`${f.kind} ${f.file} ${f.id}: ${f.reason}`);
  return failed.length ? 1 : 0;
}

export function statusCmd(ctx, o) { summary(ctx, o.area, loadEntries(ctx.work, o.area)); return 0; }

export function mergeSurvey(ctx) {
  const dir = planDir(ctx, 'survey'), to = join(ctx.work, '.helpgen', 'survey');
  let bad = 0;
  for (const f of existsSync(dir) ? readdirSync(dir).filter(x => x.endsWith('.json') && !x.endsWith('.out.json')) : []) {
    const plan = read(join(dir, f)), out = outPath(join(dir, f));
    try {
      if (!existsSync(out)) throw new Error('no answer');
      const answer = read(out), errs = validate(plan.schema, answer);
      if (errs.length) throw new Error(`invalid: ${errs.slice(0, 3).join('; ')}`);
      mkdirSync(to, { recursive: true });
      writeFileSync(join(to, f), JSON.stringify(answer));
    } catch (e) { bad++; ctx.log(`survey ${f}: ${e.message}`); }
  }
  return bad ? 1 : 0;
}
