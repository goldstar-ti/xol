// file: src/lib/personal.ts
// The personal sections of a backup (dictionary, vocab, statistics...): what the Your data card lists and the viewer opens.
import { create } from 'zustand';
import { opaque } from './io';
import { hasUnsaved, markSaved } from './session';
import { useStore } from './store';
import type { Doc } from './types';

export const SECRET = /(_key|token|secret|password|passphrase)$/;
export type Path = (string | number)[];

type View = { show: boolean; selected: string; set(p: Partial<Pick<View, 'show' | 'selected'>>): void };
export const usePersonal = create<View>(set => ({ show: false, selected: '', set }));

const memo = new WeakMap<object, { size: number; count: number }>();
const measure = (v: any) => {
  if (!v || typeof v !== 'object') return { size: JSON.stringify(v ?? null).length, count: 1 };
  let m = memo.get(v);
  if (!m) memo.set(v, m = { size: JSON.stringify(v).length, count: Array.isArray(v) ? v.length : Object.keys(v).length });
  return m;
};
export const sizeText = (chars: number) => chars < 1024 * 1024 ? `${(chars / 1024).toFixed(1)} kB` : `${(chars / 1024 / 1024).toFixed(1)} MB`;

export type Section = { name: string; value: any; size: number; count: number; editable: boolean };
export function sections(doc: Doc): Section[] {
  const { rest, order } = opaque.get();
  if (doc.kind !== 'config') return [];   // opaque still holds the last backup's sections after a layouts or theme file opens
  return order.filter(k => k !== 'settings' && k !== 'themes' && k in rest).map(name => {
    const editable = name in doc.extra, value = editable ? doc.extra[name] : rest[name];
    return { name, value, editable, ...measure(value) };
  });
}

// Moves a section from the opaque store into the document, in the document and its base alike so the Changes list stays empty.
// The opaque copy stays, so undoing every edit returns to the original; serialise prefers the document's copy.
export function unlock(name: string) {
  const s = useStore.getState(), { rest } = opaque.get();
  if (!s.doc || !(name in rest)) return;
  const add = (d: Doc | null) => d && { ...d, extra: { ...d.extra, [name]: rest[name] } };
  const dirty = hasUnsaved();   // unlocking changes nothing in the file, so it must not raise the unsaved prompt
  s.set({ doc: add(s.doc), base: add(s.base) });
  if (!dirty) markSaved();
}

const parent = (root: any, path: Path) => path.slice(0, -1).reduce((o, k) => o[k], root);
export const setAt = (d: Doc, path: Path, v: unknown) => { parent(d.extra, path)[path.at(-1)!] = v; };
export const removeAt = (d: Doc, path: Path) => {
  const p = parent(d.extra, path), k = path.at(-1)!;
  if (Array.isArray(p)) p.splice(Number(k), 1); else delete p[k];
};

// The new value for an edited primitive, or undefined when the text does not fit its type. A number stays a number and an integer stays an integer.
export function coerce(old: unknown, text: string): string | number | undefined {
  if (typeof old === 'string') return text;
  if (typeof old !== 'number' || !text.trim()) return undefined;
  const n = Number(text);
  return Number.isFinite(n) && (!Number.isInteger(old) || Number.isInteger(n)) ? n : undefined;
}
