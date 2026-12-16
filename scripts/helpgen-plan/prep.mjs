// prep, prep-check and prep-survey: split the work into plan files under .helpgen/plan/ for agents to answer.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { areas } from '../helpgen/areas.mjs';
import { CliError } from '../helpgen/cli.mjs';
import { checkerRequest, writerRequest } from '../helpgen/request.mjs';
import { loadEntries } from '../helpgen/runs.mjs';
import { surveyRequests } from '../helpgen/survey.mjs';
import { writePlan } from './brief.mjs';

export const planDir = (ctx, ...p) => join(ctx.work, '.helpgen', 'plan', ...p);
export const sha = text => createHash('sha1').update(text).digest('hex').slice(0, 12);
export function areaIds(ctx, a) {
  const list = areas(ctx.repo)[a];
  if (!list) throw new CliError(`Unknown area ${a}. Areas are ${Object.keys(areas(ctx.repo)).join(', ')}.`);
  return list;
}
const parts = p => ({ system: p.system[0].text, user: p.messages[0].content, schema: p.output_config.format.schema });

function chunks(ctx, a, kind, items, size) {
  const dir = planDir(ctx, a);
  if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.startsWith(`${kind}-`) && !f.endsWith('.out.json')) rmSync(join(dir, f));
  let n = 0;
  for (let i = 0; i < items.length; i += size) writePlan(join(dir, `${kind}-${++n}.json`), { kind, area: a, items: items.slice(i, i + size) });
  ctx.log(`${a}: ${items.length} ${kind} items in ${n} files under ${dir}.`);
  return 0;
}

export function prep(ctx, o) {
  const entries = loadEntries(ctx.work, o.area), items = [];
  for (const id of areaIds(ctx, o.area)) {
    const r = writerRequest(ctx, id);
    if (entries[id]?.sourceHash !== r.sourceHash) items.push({ id, sourceHash: r.sourceHash, ...parts(r.params) });
  }
  return chunks(ctx, o.area, 'writer', items, o.size);
}

export function prepCheck(ctx, o) {
  const entries = loadEntries(ctx.work, o.area), items = [];
  for (const id of areaIds(ctx, o.area)) {
    const e = entries[id];
    if (e?.status !== 'draft') continue;
    const p = parts(checkerRequest(ctx, id, e).params);
    items.push({ id, sourceHash: e.sourceHash, entryHash: sha(p.user), ...p });
  }
  return chunks(ctx, o.area, 'checker', items, o.size);
}

export function prepSurvey(ctx) {
  const reqs = surveyRequests(ctx);
  for (const r of reqs) writePlan(planDir(ctx, 'survey', `${r.id}.json`), { kind: 'survey', id: r.id, system: r.params.system, user: r.params.messages[0].content, schema: r.params.output_config.format.schema });
  ctx.log(`${reqs.length} survey files under ${planDir(ctx, 'survey')}.`);
  return 0;
}
