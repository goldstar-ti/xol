// The facts for one entry id: the app's text, type, range, default, manual sections and a source excerpt (60 lines at most). Never reads an export.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACTION_EXTRA, BLANK_KEY, KEY_FIELDS } from '../../src/schema/key.fields.ts';
import { CONCEPTS } from './areas.mjs';
import { mentioning, pick, render } from './manual.mjs';

const memo = new Map();
const json = (repo, p) => memo.get(repo + p) ?? (memo.set(repo + p, JSON.parse(readFileSync(join(repo, p), 'utf8'))), memo.get(repo + p));
export const SOURCE = process.env.HELPGEN_SRC ?? '/home/pj/projects/wmkeyboard';

function excerpt(basis, root = SOURCE) {
  const out = [];
  for (const b of basis) {
    const m = /^(.+):(\d+)$/.exec(b), f = m && join(root, m[1]);
    if (!f || !existsSync(f) || out.length >= 60) continue;
    const lines = memo.get(f) ?? (memo.set(f, readFileSync(f, 'utf8').split('\n')), memo.get(f)), at = Number(m[2]) - 1;
    out.push(`// ${b}`, ...lines.slice(Math.max(0, at - 2), at + 10).slice(0, 60 - out.length));
  }
  return out.slice(0, 60).join('\n');
}

const schemaLines = (repo, section, re) => {
  const doc = memo.get('doc') ?? (memo.set('doc', readFileSync(join(repo, 'docs', 'SCHEMA.md'), 'utf8')), memo.get('doc')), at = doc.indexOf(`## ${section}`);
  return doc.slice(at, doc.indexOf('\n## ', at + 1)).split('\n').filter(l => re.test(l)).join('\n');
};

export function facts(repo, id) {
  const [kind, name] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
  const meta = { path: [], route: null, since: null, manual: [] };
  let lines = [], secs = [], basis = [];
  if (kind === 'setting') {
    const e = json(repo, 'src/schema/help.map.json')[name], c = json(repo, 'src/schema/settings.catalog.json').find(x => x.k === name);
    const r = json(repo, 'src/schema/preview.ranges.json')[name];
    Object.assign(meta, { path: e.path ?? [], route: e.route ?? null, since: e.since ?? null });
    lines = [`Stored key: ${name}`, `Stored type: ${c?.t}`, `App title: ${e.title}`, e.help && `App help text: ${e.help}`, e.description && `App description: ${e.description}`,
      r && `Range: min ${r.min}, max ${r.max}, step ${r.step}, unit ${r.unit || 'none'}, default ${r.def}`];
    secs = pick(repo, e.manual); basis = e.basis ?? [];
  } else if (kind === 'key') {
    const f = KEY_FIELDS.find(x => x.k === name) ?? { t: 'json', g: 'Core (not in the editor field list)', nullable: false };
    lines = [`Key field: ${name}`, `Type: ${f.t}${f.nullable ? ', can be empty' : ''}`, `Group in the editor: ${f.g}`, f.opts && `Choices: ${f.opts.join(', ')}`, `Blank value: ${JSON.stringify(BLANK_KEY[name])}`,
      'From docs/SCHEMA.md:', schemaLines(repo, 'Keys', new RegExp(`\`${name}\``))];
    secs = mentioning(repo, name);
  } else if (kind === 'concept') {
    const c = CONCEPTS[name];
    lines = [`Concept: ${name}`, c.text, c.fields.length && `Fields involved: ${c.fields.join(', ')}`, 'From docs/SCHEMA.md:', schemaLines(repo, 'Keys', new RegExp(c.fields.map(f => `\`${f}\``).join('|') || 'KeyAlternate'))];
    secs = c.fields.flatMap(f => mentioning(repo, f, 1));
  } else if (kind === 'action') {
    lines = [`Action type: ${name}`, ACTION_EXTRA[name] && `Extra values: ${ACTION_EXTRA[name].map(f => f.k).join(', ')}`, schemaLines(repo, 'Actions', new RegExp(`\`${name}\``))];
    secs = mentioning(repo, name, 2);
  } else if (kind === 'card') {
    const c = json(repo, 'src/schema/help.cards.json').find(x => x.id === name), cat = json(repo, 'src/schema/settings.catalog.json'), rg = json(repo, 'src/schema/preview.ranges.json');
    lines = [`Card: ${c.title}`, `Advice line the card shows: ${c.advice}`, c.fields.length ? 'Fields the card sets:' : 'The card sets no fields; it shows the open layout or theme.',
      ...c.fields.map(({ f, title }) => { const r = rg[f]; return `- ${title} (${f}): ${cat.find(x => x.k === f)?.t ?? 'unknown'}${r ? `, min ${r.min}, max ${r.max}, step ${r.step}, unit ${r.unit || 'none'}, default ${r.def}` : ''}`; })];
    secs = mentioning(repo, c.title);
  } else {
    const t = json(repo, 'src/schema/theme.fields.json').find(x => x.k === name);
    lines = [`Theme field: ${name}`, `Type: ${t.t}`, `Group: ${t.g}`];
  }
  const seen = new Set();
  secs = secs.filter(s => !seen.has(s.page + s.anchor) && seen.add(s.page + s.anchor));
  meta.manual = secs.map(s => ({ page: s.page, anchor: s.anchor }));
  const text = [`Entry id: ${id}`, ...lines.filter(Boolean), '', 'Manual sections:', ...(secs.length ? secs.map(render) : ['(none found)']), '', 'Source excerpt:', excerpt(basis) || '(none)'].join('\n');
  return { text, meta };
}
