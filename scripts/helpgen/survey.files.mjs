// What the survey wrote under .helpgen/survey/, folded into the cached prefix of every request.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function surveyText(work) {
  const dir = join(work, '.helpgen', 'survey');
  const files = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [];
  if (!files.length) return 'Concept guide and glossary: not written yet. The survey has not run, so rely only on the facts in each request.';
  const all = files.map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')));
  const part = (k, fmt) => all.flatMap(a => a[k] ?? []).map(fmt).join('\n');
  return ['Concept guide:', all.map(a => a.guide).filter(Boolean).join('\n\n').slice(0, 20000),
    'Glossary:', part('glossary', g => `- ${g.term}: ${g.meaning}`), 'Dependencies:', part('dependencies', d => `- ${d.from} -> ${d.to}: ${d.note}`)].join('\n');
}
