// Prompt building. The system block (rules plus survey output) is identical for every request, so it is a cached prefix with a one-hour TTL.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { facts } from './context.mjs';
import { surveyText } from './survey.files.mjs';

const here = p => new URL(p, import.meta.url);
const schema = JSON.parse(readFileSync(here('./entry.schema.json'), 'utf8'));
export const MODEL = 'claude-opus-5-5';
const WRITER_FIELDS = ['title', 'kind', 'summary', 'tryIt', 'values', 'options', 'onOff', 'technical', 'depends', 'affects', 'confirmed', 'basis'];

export const writerSchema = (() => {
  const properties = Object.fromEntries(WRITER_FIELDS.map(k => [k, schema.properties[k]]));
  properties.onOff = { anyOf: [schema.properties.onOff, { type: 'null' }] };
  return { type: 'object', additionalProperties: false, required: WRITER_FIELDS, properties };
})();

export const checkerSchema = {
  type: 'object', additionalProperties: false, required: ['verdict', 'reasons'],
  properties: { verdict: { type: 'string', enum: ['ok', 'flag'] }, reasons: { type: 'array', items: { type: 'string' } } },
};

const system = work => [{ type: 'text', text: `${readFileSync(here('./rules.md'), 'utf8')}\n${surveyText(work)}`, cache_control: { type: 'ephemeral', ttl: '1h' } }];
const shape = (system, content, format) => ({ model: MODEL, max_tokens: 16000, system, messages: [{ role: 'user', content }], output_config: { effort: 'high', format: { type: 'json_schema', schema: format } } });

export function writerRequest(ctx, id) {
  const { text, meta } = facts(ctx.repo, id);
  const sourceHash = createHash('sha1').update(text).digest('hex').slice(0, 12);
  return { id, meta, sourceHash, params: shape(system(ctx.work), `Write the help entry for this item.\n\n${text}`, writerSchema) };
}

export function checkerRequest(ctx, id, entry) {
  const { text } = facts(ctx.repo, id);
  const written = Object.fromEntries(WRITER_FIELDS.filter(k => k in entry).map(k => [k, entry[k]]));
  return { id, params: shape(system(ctx.work), `Check this help entry against the facts. Answer ok only if every claim is supported.\n\nFacts:\n${text}\n\nEntry:\n${JSON.stringify(written)}`, checkerSchema) };
}
