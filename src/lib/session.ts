import { fileName, opaque, saveFile, serialise, stamp } from './io';
import { useStore, type Version } from './store';
import type { Doc } from './types';

export type Session = { format: 'xol-session'; version: 1; file: string; doc: Doc | null; base: Doc | null; versions: Version[]; opaque: ReturnType<typeof opaque.get>; renamed?: boolean };

export const snapshot = (): Session => {
  const { file, doc, base, versions } = useStore.getState();
  return { format: 'xol-session', version: 1, file, doc, base, versions, opaque: opaque.get(), renamed };
};

export const isSession = (text: string) => text.startsWith('{"format":"xol-session"');

export function resume(s: Session) {
  if (s.format !== 'xol-session' || s.version !== 1) throw new Error('This is not an XOL session file.');
  opaque.set(s.opaque);
  const withExtra = (d: Doc | null) => d && { ...d, extra: d.extra ?? {} }, doc = withExtra(s.doc);   // an older session has no extra
  useStore.setState({
    doc, base: withExtra(s.base), file: s.file, versions: s.versions.map(v => ({ ...v, doc: withExtra(v.doc)! })), past: [], future: [], sel: [], layer: 'letters',
    layoutId: doc?.layouts[0]?.id ?? '', themeId: doc?.settings.keyboard_theme_id?.value ?? doc?.themes[0]?.id ?? '',
  });
  renamed = s.renamed ?? false;             // the snapshot carries `file`, so the flag has to come with it or the bar and the save disagree
  markUnsaved();
}

let saved = true;
export const markSaved = () => { saved = true; };
export const markUnsaved = () => { saved = false; };
export const hasUnsaved = () => !saved;

const db = () => new Promise<IDBObjectStore>((ok, fail) => {
  const r = indexedDB.open('xol', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('s');
  r.onsuccess = () => ok(r.result.transaction('s', 'readwrite').objectStore('s'));
  r.onerror = () => fail(r.error);
});
const wait = <T>(q: IDBRequest<T>) => new Promise<T>((ok, fail) => { q.onsuccess = () => ok(q.result); q.onerror = () => fail(q.error); });

export const loadSaved = async () => (await wait((await db()).get('session'))) as Session | undefined;
export const discardSaved = async () => { await wait((await db()).delete('session')); };

export function startAutosave() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return useStore.subscribe((s, prev) => {
    if (s.doc !== prev.doc) saved = false;
    if (!s.doc || timer || (s.doc === prev.doc && s.versions === prev.versions)) return;
    timer = setTimeout(async () => { timer = undefined; try { await wait((await db()).put(snapshot(), 'session')); } catch { /* storage full or blocked: the file save still works */ } }, 2000);
  });
}

let renamed = false;
export const rename = (file: string) => { useStore.setState({ file }); renamed = true; };
export const clearRename = () => { renamed = false; };

export async function saveDoc(as: Doc['kind']) {
  const s = useStore.getState(), doc = s.doc;
  if (!doc) return false;
  const layout = doc.layouts.find(l => l.id === s.layoutId) ?? doc.layouts[0], theme = doc.themes.find(t => t.id === s.themeId) ?? doc.themes[0];
  const ext = as === 'layouts' ? 'wmlayouts.json' : as === 'theme' ? 'wmtheme.json' : 'wmconfig.json';
  const name = renamed && s.file ? fileName(s.file.replace(/(\.wm[a-z]+)?\.json$/, ''), ext) : as === 'layouts' ? fileName(layout?.name ?? 'layout', 'wmlayouts.json') : as === 'theme' ? fileName(theme?.name ?? 'theme', 'wmtheme.json') : doc.partial && s.file ? fileName(s.file.replace(/(\.wm[a-z]+)?\.json$/, ''), ext) : `wmkeyboard-backup-${stamp()}.wmconfig.json`;
  const ok = await saveFile(name, serialise(doc, as, as === 'theme' ? s.themeId : as === 'layouts' && doc.kind !== 'layouts' ? s.layoutId : undefined));
  if (ok) markSaved();
  return ok;
}

export const mayLeave = async (choice: 'save' | 'skip' | 'cancel') => choice === 'skip' || (choice === 'save' && await saveDoc(useStore.getState().doc!.kind));
