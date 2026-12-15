// Pure helpers for the entry extras: version marks, the phone link, scale positions, the current value line and status marks.
import type { Entry, EntryStatus } from './helptypes';

export type Span = { min: number | null; max: number | null; def: number | null; unit?: string };

export const version = (s?: string | null): number[] | undefined => { const m = /^\d+(?:\.\d+)*/.exec((s ?? '').trim()); return m ? m[0].split('.').map(Number) : undefined; };

export function cmpVersion(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return Math.sign(d); }
  return 0;
}

export function sinceMark(since: string | null, backup?: string): { text: string; older: boolean } | undefined {
  if (since == null) return undefined;
  const b = version(backup), s = version(since);
  if (!b) return { text: `Added in ${since}.`, older: false };
  return { text: `Added in ${since}; your backup is from ${backup!.trim()}.`, older: !!s && cmpVersion(b, s) < 0 };
}

export const openLink = (route: string, res?: string, since?: string) =>
  `https://wmkeyboard.pages.dev/open/?route=${encodeURIComponent(route)}${res ? `&setting=${encodeURIComponent(res)}` : ''}${since ? `&since=${encodeURIComponent(since)}` : ''}`;

const frac = (v: number, min: number, max: number) => max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0;
export function marks(r: Span | undefined, value: unknown): { def?: number; at?: number } | undefined {
  if (!r || typeof r.min !== 'number' || typeof r.max !== 'number') return undefined;
  const { min, max } = r;
  return { def: typeof r.def === 'number' ? frac(r.def, min, max) : undefined, at: typeof value === 'number' && Number.isFinite(value) ? frac(value, min, max) : undefined };
}

export const scaleText = (r: Span) => `From ${r.min} to ${r.max}${r.unit ? ` ${r.unit}` : ''}${typeof r.def === 'number' ? `, default ${r.def}` : ''}`;

export function currentLine(e: Entry, value: unknown): string | undefined {
  if (value == null) return undefined;
  if (e.onOff && typeof value === 'boolean') return value ? 'On' : 'Off';
  const s = String(value);
  return e.options?.find(o => o.name === s)?.name ?? e.values?.find(v => v.value === s)?.value;
}

export const STATUS_MARK: Partial<Record<EntryStatus, string>> = {
  draft: 'Draft, not checked yet', flagged: 'Flagged by the checker', refused: 'The writer refused this one', stale: 'The app changed since this was written',
};
