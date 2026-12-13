// One claude-fable-5-2 pass per manual area: concept guide, glossary and dependency map into .helpgen/survey/.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { estimate, summary, usd } from './estimate.mjs';
import { record, total } from './ledger.mjs';
import { prices } from './prices.mjs';
import { sections } from './manual.mjs';
import { loadRun, saveRun } from './runs.mjs';

const MODEL = 'claude-fable-5-2';
export const SURVEY_AREAS = {
  start: ['start', 'accessibility'], typing: ['typing'], tools: ['tools'], themes: ['themes', 'emoji'], languages: ['languages', 'smart'],
  reference: ['reference', 'addons', 'plugins', 'privacy', 'development', 'media-kit'],
};
const pair = (a, b, c) => ({ type: 'object', additionalProperties: false, required: [a, b, c], properties: { [a]: { type: 'string' }, [b]: { type: 'string' }, [c]: { type: 'string' } } });
const format = {
  type: 'object', additionalProperties: false, required: ['guide', 'glossary', 'dependencies'],
  properties: { guide: { type: 'string' }, glossary: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['term', 'meaning'], properties: { term: { type: 'string' }, meaning: { type: 'string' } } } }, dependencies: { type: 'array', items: pair('from', 'to', 'note') } },
};
const SYSTEM = 'You survey one area of the XOL manual for a help writer. Write a concept guide (plain Australian English, no em dashes) explaining how the area fits together, a glossary of the terms it uses, and a dependency map of which settings or keys affect which. Use only what the manual text says.';

export function surveyRequests(ctx) {
  return Object.entries(SURVEY_AREAS).map(([area, dirs]) => {
    const text = sections(ctx.repo).filter(s => dirs.some(d => s.page === d || s.page.startsWith(`${d}/`))).map(s => `## ${s.heading} [${s.page}]\n${s.text}`).join('\n\n').slice(0, 400000);
    return { id: area, params: { model: MODEL, max_tokens: 48000, system: SYSTEM, messages: [{ role: 'user', content: text }], output_config: { effort: 'high', format: { type: 'json_schema', schema: format } } } };
  });
}

export const estimateSurvey = (ctx, reqs) => estimate(ctx, reqs, { batch: false, cached: false, outTokens: prices.assume.surveyOutput });

export async function survey(ctx, o) {
  const dir = join(ctx.work, '.helpgen', 'survey'), run = loadRun(ctx.work, 'survey');
  const todo = surveyRequests(ctx).filter(r => !existsSync(join(dir, `${r.id}.json`)));
  if (!todo.length) { ctx.log('The survey is already written.'); return 0; }
  const client = await ctx.getClient(), spent = total(ctx.work, 'survey'), est = await estimateSurvey({ ...ctx, client }, todo);
  run.budget = o.budget;
  if (est.total > o.budget - spent) { ctx.log(`Refused. ${summary('survey', est)}\nBudget ${usd(o.budget)}, already spent ${usd(spent)}. Nothing was submitted.`); return 1; }
  mkdirSync(dir, { recursive: true });
  for (const r of todo) {
    if (total(ctx.work, 'survey') >= o.budget) { run.stopped = true; break; }
    const msg = await client.messages.stream(r.params).finalMessage();
    record(ctx.work, { area: 'survey', id: r.id, model: MODEL, kind: 'survey', usage: msg.usage, batch: false });
    const block = msg.stop_reason === 'end_turn' && msg.content.find(c => c.type === 'text');
    if (msg.stop_reason === 'refusal') run.refused[r.id] = { category: msg.stop_details?.category ?? null, kind: 'survey' };
    else if (!block) run.errors[r.id] = `No usable reply (stop reason ${msg.stop_reason}).`;
    else writeFileSync(join(dir, `${r.id}.json`), block.text);
  }
  saveRun(ctx.work, run);
  ctx.log(`Survey done for ${todo.length - Object.keys(run.refused).length - Object.keys(run.errors).length} areas. Spend ${usd(total(ctx.work, 'survey'))}.`);
  return 0;
}

export function approve(ctx) {
  const dir = join(ctx.work, '.helpgen', 'survey');
  const all = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(dir, f), 'utf8'))) : [];
  mkdirSync(join(ctx.work, 'src', 'schema', 'help'), { recursive: true });
  writeFileSync(join(ctx.work, 'src', 'schema', 'help', 'concepts.json'), `${JSON.stringify({ guide: all.map(a => a.guide), glossary: all.flatMap(a => a.glossary), dependencies: all.flatMap(a => a.dependencies) }, null, 1)}\n`);
  ctx.log(`Wrote src/schema/help/concepts.json from ${all.length} survey files.`);
  return 0;
}
