// What the Ask box may propose: a list of field changes checked before they are shown, and the one write that applies the ticked ones.
// Nothing here edits until apply runs inside store.edit.
import { create } from 'zustand';
import catalog from '../schema/settings.catalog.json';
import themeFields from '../schema/theme.fields.json';
import type { Msg } from './asktypes';
import { clamp, fieldOf, invalid, range, read, write } from './preview';
import { withheld } from './redact';
import type { Doc, Theme } from './types';

export type Change = { field: string; value: unknown; why: string };
export type Offer = { kind: 'show'; id: string; field: string } | { kind: 'propose'; id: string; changes: Change[] };
export const MAX_CHANGES = 20;

const themeOf = (d: Pick<Doc, 'themes'>, id?: string): Theme | undefined => d.themes.find(t => t.id === id) ?? d.themes[0];
const SETTINGS = new Set((catalog as { k: string }[]).map(e => e.k));
const DENY = new Set(['name', 'backgroundImage', 'backgroundImageLandscape', 'fontId', 'soundCustomId', 'ruleSheet']);
const THEME = new Set((themeFields as { k: string }[]).map(f => f.k).filter(k => !DENY.has(k) && !/Base64$/.test(k)));
const KIND = { bool: 'boolean', int: 'number', float: 'number', text: 'string' } as const;

// Why `c` cannot be applied, or null when it can.
export function check(c: Change, doc: Doc | null, o: { creds?: Set<string>; themeId?: string } = {}): string | null {
  const f = c.field;
  if (f.startsWith('personal:')) return 'Personal sections are never changed from the Ask box.';
  if (withheld(f, o.creds ?? new Set())) return 'This field holds a secret, so the Ask box never changes it.';
  if (!doc) return 'Open a file first.';
  if (f.startsWith('key.')) return 'Key fields are not changed from the Ask box.';
  if (/[[.]/.test(f.replace(/^theme\./, '')) || !(f.startsWith('theme.') ? THEME.has(f.slice(6)) : SETTINGS.has(f))) return 'There is no such field.';
  if (f.startsWith('theme.') && !themeOf(doc, o.themeId)) return 'This file has no theme to change.';
  const v = c.value, r = range(f), t = fieldOf(f).t;
  if (f.startsWith('theme.') && (!(t in KIND) || typeof v !== KIND[t as keyof typeof KIND])) return t in KIND ? `This field takes ${KIND[t as keyof typeof KIND]} values.` : 'Not confirmed on the phone, so the Ask box does not change it.';
  const bad = invalid(f, v);
  if (bad) return bad;
  if (v == null) return 'Give a value to set.';
  if (typeof v === 'number' && r) {
    if ((r.min != null && v < r.min) || (r.max != null && v > r.max)) return `Use a value from ${r.min ?? 'any'} to ${r.max ?? 'any'}.`;
    const c2 = clamp(f, v);
    if (c2 !== v) return `The phone takes ${c2} here, not ${v}.`;
  }
  return null;
}

export const current = (doc: Doc, f: string, themeId?: string) => read(doc, f, { theme: themeOf(doc, themeId) }).value;

// Writes the changes that pass check, in the draft of one store.edit. Returns how many it wrote. With no credential set loaded it writes nothing, as a credential field would pass.
export function apply(d: Doc, changes: Change[], o: { creds?: Set<string>; themeId?: string } = {}): number {
  let n = 0;
  if (!o.creds?.size) return n;
  for (const c of changes) if (!check(c, d, o)) { write(d, c.field, c.value, { theme: themeOf(d, o.themeId) }); n++; }
  return n;
}

const asChange = (x: any): Change | null => x && typeof x.field === 'string' ? { field: x.field, value: x.value, why: typeof x.why === 'string' ? x.why : '' } : null;
// The offers the model made in each turn of a thread, read from its saved tool calls. Index 0 is the first turn.
export function offersOf(messages: Msg[]): Offer[][] {
  const turns: Offer[][] = [];
  for (const m of messages) {
    if (m.role === 'user' && typeof m.content === 'string') turns.push([]);
    else if (m.role === 'assistant' && Array.isArray(m.content) && turns.length) for (const b of m.content) {
      const i = b.input as any;
      if (b.type !== 'tool_use' || !b.id) continue;
      if (b.name === 'show_me' && typeof i?.field === 'string') turns.at(-1)!.push({ kind: 'show', id: b.id, field: i.field });
      if (b.name === 'propose_changes' && Array.isArray(i?.changes)) turns.at(-1)!.push({ kind: 'propose', id: b.id, changes: i.changes.slice(0, MAX_CHANGES).map(asChange).filter((x: Change | null): x is Change => !!x) });
    }
  }
  return turns;
}

export const useDone = create<{ done: Record<string, 'applied' | 'discarded'>; mark(id: string, how: 'applied' | 'discarded'): void }>(set => ({ done: {}, mark: (id, how) => set(s => ({ done: { ...s.done, [id]: how } })) }));
