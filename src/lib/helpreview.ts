// Review state for the Help review card: approvals, edits and notes, kept in this browser only and exported as notes for `helpgen apply`.
// No React and no runtime imports, so scripts/helpgen/apply.mjs can load it too.
import type { Entry, EntryStatus } from './helptypes.ts';
import { sample } from './sample.ts';

export type Line = { value: string; meaning: string };
export type Edit = { summary?: string; tryIt?: string; values?: Line[] };
export type Rec = { area: string; sourceHash: string; approve?: true; edit?: Edit; note?: string };
export type State = Record<string, Rec>;
export type Notes = { format: 'xol-help-notes'; version: 1; at: string; entries: (Rec & { id: string })[] };

export const KEY = 'wmks.helpreview';
export const STATUSES: EntryStatus[] = ['draft', 'checked', 'flagged', 'refused', 'edited', 'approved', 'stale'];

export function load(): State {
  try { const v = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
export function save(s: State) { try { globalThis.localStorage?.setItem(KEY, JSON.stringify(s)); } catch { /* storage is optional */ } }

// The rows an edit can change: values, options and the on and off text, as label and text pairs.
export const rows = (e: Entry): Line[] => [
  ...(e.onOff ? [{ value: 'On', meaning: e.onOff.on }, { value: 'Off', meaning: e.onOff.off }] : []),
  ...(e.options ?? []).map(o => ({ value: o.name, meaning: o.meaning })),
  ...(e.values ?? []).map(v => ({ value: v.value, meaning: v.meaning })),
];

export function applyEdit(e: Entry, ed: Edit = {}): Entry {
  const t = (label: string, was: string) => ed.values?.find(x => x.value === label)?.meaning ?? was;
  const out: Entry = { ...e, summary: ed.summary ?? e.summary, tryIt: ed.tryIt ?? e.tryIt };
  if (e.values) out.values = e.values.map(v => ({ ...v, meaning: t(v.value, v.meaning) }));
  if (e.options) out.options = e.options.map(o => ({ ...o, meaning: t(o.name, o.meaning) }));
  if (e.onOff) out.onOff = { on: t('On', e.onOff.on), off: t('Off', e.onOff.off) };
  return out;
}

const put = (s: State, e: Entry, area: string, patch: Partial<Rec>): State => {
  const was = s[e.id]?.sourceHash === e.sourceHash ? s[e.id] : undefined;
  return { ...s, [e.id]: { ...was, area, sourceHash: e.sourceHash, ...patch } };
};
export const approve = (s: State, e: Entry, area: string) => put(s, e, area, { approve: true });
export const saveEdit = (s: State, e: Entry, area: string, ed: Edit) => put(s, e, area, { edit: ed });
export const saveNote = (s: State, e: Entry, area: string, note: string) => put(s, e, area, { note });

// The entry as the person sees it: their edit laid over the generated text, and their status. A record kept against an older source hash no longer applies.
export function view(e: Entry, s: State): Entry {
  const r = s[e.id]?.sourceHash === e.sourceHash ? s[e.id] : undefined;
  if (!r) return e;
  const out = r.edit ? applyEdit(e, r.edit) : e;
  return r.approve ? { ...out, status: 'approved' } : r.edit ? { ...out, status: 'edited' } : out;
}

export function group(entries: Entry[], s: State, q = ''): { status: EntryStatus; entries: Entry[] }[] {
  const seen = entries.map(e => view(e, s)).filter(e => !q || `${e.id} ${e.title} ${e.summary}`.toLowerCase().includes(q.toLowerCase()));
  return STATUSES.map(status => ({ status, entries: seen.filter(e => e.status === status) }));
}

export const exportNotes = (s: State, at = new Date()): Notes => ({
  format: 'xol-help-notes', version: 1, at: at.toISOString(),
  entries: Object.entries(s).map(([id, r]) => ({ id, area: r.area, sourceHash: r.sourceHash, ...(r.approve && { approve: true as const }), ...(r.edit && { edit: r.edit }), ...(r.note && { note: r.note }) })),
});

const OPEN: EntryStatus[] = ['flagged', 'refused', 'stale'];
const upper = (a: string) => a[0].toUpperCase() + a.slice(1);

// The area's review sample (30 entries chosen by the area name, as `helpgen release` chooses them) plus every entry that still blocks a release.
export function reviewSample(entries: Entry[], area: string): Entry[] {
  const ids = new Set(sample(entries.map(e => e.id), area));
  return entries.filter(e => ids.has(e.id) || OPEN.includes(e.status));
}

export function readiness(area: string, entries: Entry[], s: State, released?: string): string {
  if (released) return `${upper(area)} is released.`;
  const ids = new Set(sample(entries.map(e => e.id), area)), seen = entries.map(e => view(e, s));
  const done = seen.filter(e => ids.has(e.id) && (e.status === 'approved' || e.status === 'edited')).length, open = seen.filter(e => OPEN.includes(e.status)).length;
  return `${upper(area)}: ${done} of ${ids.size} sample entries approved, ${open ? `${open} flagged left` : 'none flagged'}. ${done < ids.size || open ? 'Approve the rest, export' : 'Export'} the notes, run npm run helpgen -- apply <notes>, then npm run helpgen -- release ${area}.`;
}
