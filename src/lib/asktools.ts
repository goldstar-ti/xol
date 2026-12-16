// The tools the Ask box lets the model call. Each only reads XOL's own data and returns text; a failure throws and the loop sends it back as an error result.
import type { Tool } from './asktypes';
import { snippet } from './manualnav';
import { MAX_CHANGES } from './askchange';
import { fieldOf, known, read } from './preview';
import { credentials, scrub, WITHHELD, withheld } from './redact';
import { queryTerms, type Hit } from './search';
import type { Entry } from './helptypes';
import type { MNode } from './help';
import type { Doc } from './types';

export type Ctx = { doc: Doc | null; themeId: string; personal: boolean; sections: { name: string; value: unknown }[] };
export type Data = {
  search(query: string): Promise<Hit[]>; page(path: string): Promise<{ title: string; body: MNode[] } | undefined>; section(body: MNode[], anchor: string): MNode[];
  entry(id: string): Promise<Entry>; fields(): Promise<Record<string, { cls: string; title: string }>>; ctx(): Ctx;
};
export const MAX_PAGE = 12000, MAX_FIELDS = 200, MAX_SECTION = 4000;

const prop = (description: string, type = 'string') => ({ type, description });
const tool = (name: string, description: string, properties: Record<string, object>, required: string[]): Tool =>
  ({ name, description, eager_input_streaming: true, input_schema: { type: 'object', properties, required } });

export const TOOLS: Tool[] = [
  tool('search_manual', 'Search the WM Keyboard manual. Returns up to 8 sections with path, anchor, heading and a snippet.', { query: prop('Words to search for.') }, ['query']),
  tool('read_manual', `Read the plain text of a manual page, or of one section of it, cut at about ${MAX_PAGE} characters.`, { path: prop('A page path from search_manual, for example typing/gestures.'), anchor: prop('A section anchor from search_manual. Leave out to read the whole page.') }, ['path']),
  tool('read_help', 'Read the help entry for a setting, theme field, key field or card, for example setting:haptic_style.', { id: prop('The help id.') }, ['id']),
  tool('list_fields', "Find setting and theme field names and titles that match some words, so you know what to read with read_values. Also lists personal sections as personal:<name>.", { query: prop('Words to look for.') }, ['query']),
  tool('read_values', `Read current values from the open file, at most ${MAX_FIELDS} fields a call. A field is a setting name, theme.<name>, or personal:<section>. Secrets are shown as ${WITHHELD}.`, { fields: { type: 'array', items: { type: 'string' }, description: 'Field names.' } }, ['fields']),
  tool('show_me', 'Offer the person a Show me button for one setting or theme field, which spotlights its card and previews its lowest, default and highest values. It changes nothing and returns at once.', { field: prop('A setting name or theme.<name>.') }, ['field']),
  tool('propose_changes', `Propose setting changes as a list the person previews and applies. It never edits and returns at once. At most ${MAX_CHANGES} changes. Use it only when asked for a change.`, { changes: { type: 'array', description: 'The changes.', items: { type: 'object', properties: { field: prop('A setting name or theme.<name>.'), value: { description: 'The new value, of the field type.' }, why: prop('Why, in one sentence.') }, required: ['field', 'value', 'why'] } } }, ['changes']),
];

const text = (v: unknown, name: string) => { if (typeof v !== 'string' || !v.trim()) throw new Error(`${name} must be some text.`); return v; };
const BLOCK = new Set(['p', 'h', 'li', 'list', 'steps', 'aside', 'quote', 'card', 'link-card', 'tab', 'code', 'table']);
export function plain(n: MNode): string {
  if (typeof n === 'string') return n;
  if (n.t === 'icode' || n.t === 'code') return n.v;
  if (n.t === 'keycap') return n.text;
  if (n.t === 'settings-path') return n.path;
  const kids = n.t === 'table' ? [...n.head, ...n.rows.flat()].map((c: MNode[]) => c.map(plain).join('')).join(' | ') : (n.c ?? []).map(plain).join('') || n.title || n.label || '';
  return BLOCK.has(n.t) ? `\n${n.t === 'h' ? '#'.repeat(Math.min(6, n.d)) + ' ' : ''}${kids}\n` : kids;
}

export async function run(name: string, input: any, d: Data): Promise<string> {
  const { doc, themeId, personal, sections } = d.ctx();
  switch (name) {
    case 'search_manual': {
      const q = text(input?.query, 'query'), terms = queryTerms(q);
      return JSON.stringify((await d.search(q)).slice(0, 8).map(h => ({ path: h.path, anchor: h.anchor, heading: h.heading, snippet: snippet(h.text, terms, 240).text })));
    }
    case 'read_manual': {
      const page = await d.page(text(input?.path, 'path'));
      if (!page) throw new Error('There is no manual page with that path. Use search_manual to find one.');
      const body = (typeof input?.anchor === 'string' && input.anchor ? d.section(page.body, input.anchor) : page.body).map(plain).join('').replace(/\n{3,}/g, '\n\n').trim();
      return body.length > MAX_PAGE ? `${body.slice(0, MAX_PAGE)}\n[Cut here: the section is longer. Read a narrower section by its anchor.]` : body || 'That section is empty or was not found.';
    }
    case 'read_help': {
      const e = await d.entry(text(input?.id, 'id'));
      return JSON.stringify({ id: e.id, title: e.title, kind: e.kind, summary: e.summary, tryIt: e.tryIt, technical: e.technical, path: e.path, manual: e.manual, values: e.values, options: e.options, onOff: e.onOff });
    }
    case 'list_fields': {
      const words = text(input?.query, 'query').toLowerCase().split(/\s+/), map = await d.fields(), creds = credentials(map);
      const rows = Object.entries(map).map(([k, m]) => ({ k, m, n: words.filter(w => `${k} ${m.title}`.toLowerCase().includes(w)).length })).filter(r => r.n).sort((a, b) => b.n - a.n).slice(0, 30)
        .map(({ k, m }) => ({ name: k, title: m.title, ...(creds.has(k) ? { note: 'credential, never readable' } : {}) }));
      return JSON.stringify({ fields: rows, personal: sections.filter(s => words.some(w => `personal:${s.name}`.includes(w))).map(s => `personal:${s.name}`) });
    }
    case 'read_values': {
      if (!Array.isArray(input?.fields) || input.fields.some((f: unknown) => typeof f !== 'string')) throw new Error('fields must be a list of field names.');
      if (!doc) return 'No file is open, so there are no values to read. Ask the person to open one.';
      const map = await d.fields(), creds = credentials(map), theme = doc.themes.find(t => t.id === themeId), out: Record<string, unknown> = {};
      for (const f of (input.fields as string[]).slice(0, MAX_FIELDS)) {
        const sec = f.startsWith('personal:') ? sections.find(s => s.name === f.slice(9)) : undefined;
        if (f.startsWith('personal:')) out[f] = !personal ? WITHHELD : sec ? JSON.stringify(scrub(sec.value, creds)).slice(0, MAX_SECTION) : 'No such section.';
        else if (withheld(f, creds) || (!/^(theme|key)\./.test(f) && !(f in map))) out[f] = WITHHELD;
        else { const r = read(doc, f, { theme }); out[f] = { value: scrub(r.value, creds, f), from: r.from }; }
      }
      return JSON.stringify(out);
    }
    case 'show_me': {
      const f = text(input?.field, 'field');
      if (!known(f)) throw new Error('There is no such field. Use list_fields to find its name.');
      return `Offered Show me for ${(await d.fields())[f]?.title ?? fieldOf(f).k.replace(/_/g, ' ')}.`;
    }
    case 'propose_changes': {
      if (!Array.isArray(input?.changes) || !input.changes.length) throw new Error('changes must be a list with at least one change.');
      if (input.changes.length > MAX_CHANGES) throw new Error(`Propose at most ${MAX_CHANGES} changes at a time.`);
      return `Listed ${input.changes.length} change${input.changes.length === 1 ? '' : 's'} for the person to review.`;
    }
    default: throw new Error(`There is no tool called ${name}.`);
  }
}
