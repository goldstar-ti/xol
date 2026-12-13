// file: src/lib/io.ts
import type { Doc, Obj } from './types';

// Config sections the editor never edits (dictionary, vocab, statistics...). Kept out of the
// store so undo history and immer never touch several megabytes of personal data.
let rest: Obj = {};
let order: string[] = [];
export const opaque = { get: () => ({ rest, order }), set: (o: { rest: Obj; order: string[] }) => ({ rest, order } = o) };

export function parse(text: string): Doc {
  const d = JSON.parse(text);
  if (d.format === 'wmkeyboard-config') {
    const { sections, ...env } = d;
    const { settings = {}, themes = [], ...others } = sections;
    rest = others; order = Object.keys(sections);
    return { kind: 'config', env, settings, themes, layouts: JSON.parse(settings.custom_layouts?.value ?? '[]'), extra: {} };
  }
  if (d.format === 'wmkeyboard-layouts') { const { layouts, ...env } = d; return { kind: 'layouts', env, settings: {}, themes: [], layouts, extra: {} }; }
  if (d.layout?.layers) { const { layout, ...env } = d; return { kind: 'layouts', env, settings: {}, themes: [], layouts: [layout], extra: {} }; }
  if ('keyBackground' in d) return { kind: 'theme', env: {}, settings: {}, themes: [d], layouts: [], extra: {} };
  throw new Error('This is not a WM Keyboard config, layouts or theme file.');
}

export function serialise(doc: Doc, as: Doc['kind'], id?: string): string {
  if (as === 'theme') return JSON.stringify(doc.themes.find(t => t.id === id) ?? doc.themes[0]);
  if (as === 'layouts') {
    const { appVersion = 0, appVersionName = '', icons = [] } = doc.env;
    const layouts = id ? doc.layouts.filter(l => l.id === id) : doc.layouts;
    return JSON.stringify({ format: 'wmkeyboard-layouts', version: 1, appVersion, appVersionName, layouts, icons });
  }
  if (doc.kind !== 'config') throw new Error('Open a .wmconfig.json backup before saving one.');
  if (doc.partial) return JSON.stringify({ ...doc.env, sections: { settings: doc.settings } });
  const settings = { ...doc.settings, custom_layouts: { type: 'string', value: JSON.stringify(doc.layouts) } };
  const all: Obj = { ...rest, ...doc.extra, settings, themes: doc.themes };
  return JSON.stringify({ ...doc.env, sections: Object.fromEntries(order.map(k => [k, all[k]])) });
}

export type Change = { path: string; a: unknown; b: unknown };
// Structural diff. Immer shares unchanged subtrees, so `a === b` prunes almost everything.
export function diff(a: any, b: any, path = '', out: Change[] = []): Change[] {
  if (a === b) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b))
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], path ? `${path}.${k}` : k, out);
  else out.push({ path, a, b });
  return out;
}

type Picker = (o: object) => Promise<{ createWritable(): Promise<{ write(t: string): Promise<void>; close(): Promise<void> }> }>;

// Resolves true when the file was written, false when the person cancelled the picker.
export async function saveFile(name: string, text: string): Promise<boolean> {
  if ('showSaveFilePicker' in window) {
    try {
      const h = await (window as unknown as { showSaveFilePicker: Picker }).showSaveFilePicker({ suggestedName: name, id: 'wmks', types: [{ description: 'WM Keyboard file', accept: { 'application/json': ['.json'] } }] });
      const w = await h.createWritable(); await w.write(text); await w.close();
    } catch (e) { if ((e as Error).name !== 'AbortError') throw e; return false; }
    return true;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
  a.click(); URL.revokeObjectURL(a.href);
  return true;
}
export const fileName = (base: string, ext: string) => `${base.replace(/[\\/:*?"<>|]|\s+/g, '-')}.${ext}`;
export const stamp = (d = new Date()) => d.toISOString().slice(0, 16).replace(/[-:T]/g, '');
