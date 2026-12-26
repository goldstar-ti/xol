// What the ask can do: a short list of moves, each checked before it runs. The same move can be done for you, or taught, one real tap at a time (guide.tsx).
// Moves come from ask.ts (built-in answers) or from Claude, so nothing in one is trusted: names are looked up, numbers are kept in range, and all of it lands in one Undo.
import { argb } from './core/colour';
import { activeLayout, activeTheme, layerNames, ROW, THEMES, allLayouts, allThemes, view, type Row } from './core/doc';
import { addr, at as cell, insertKey, move as moveKeys, remove } from './core/ops';
import { useStore } from './core/store';
import type { Key, Layer, Obj } from './core/types';
import { ACTIONS } from './data/demos';
import { setRow, themed, THEMED, valOf } from './find';
import { say as sayValue } from './settings';
import { editLayer, editTheme, layoutNow, st, themeNow, useLayout as pickLayout, useTheme as pickTheme } from './state';
import { PARTS as COLOURS } from './theme';

export type KeySpec = { shows?: string; types?: string; width?: number; hold?: string[]; swipe?: Record<string, string>; does?: string };
export type Move =
  | { do: 'set'; key: string; value: string | number | boolean } | { do: 'open'; key: string }
  | { do: 'row'; at?: number; keys?: KeySpec[]; layer?: string } | { do: 'add'; row: number; index?: number; key: KeySpec; layer?: string }
  | { do: 'key'; key: string; set: KeySpec; layer?: string } | { do: 'move'; key: string; row: number; index?: number; layer?: string } | { do: 'delete'; keys: string[]; layer?: string }
  | { do: 'theme'; id: string } | { do: 'layout'; id: string } | { do: 'colour'; part: string; which: string; colour: string } | { do: 'shape'; corners?: number; edge?: number; shape?: string };
export type Option = { name: string; moves: Move[] };
export type Answer = { say: string; options: Option[]; from: 'here' | 'claude' };

const no = (why: string): never => { throw new Error(why); };
const num = (v: unknown, a: number, z: number, d: number) => (typeof v === 'number' && isFinite(v) ? Math.min(z, Math.max(a, v)) : d);
const word = (v: unknown, n = 40) => [...String(v ?? '')].slice(0, n).join('');
export const actOfId = (id: string) => ACTIONS.find(a => a.id === id);
const LABEL: Record<string, string> = { shift: '⇧', delete: '⌫', enter: '⏎', newline: '⏎', language_switch: '🌐', space: ' ', tab: 'Tab', left: '←', right: '→', up: '↑', down: '↓' };

// ---- checking what came in
export const layerId = (x: unknown): string => { const all = layerNames(layoutNow(st().doc!, st().layoutId)), s = word(x); return all.find(([i, n]) => i === s || n.toLowerCase() === s.toLowerCase())?.[0] ?? (s ? no(`There is no layer called ${s}.`) : st().layer); };
function spec(x: any): KeySpec {
  const o: KeySpec = {}; if (!x || typeof x !== 'object') return no('A key in the answer was not clear.');
  if (x.shows != null) o.shows = word(x.shows, 16); if (x.types != null) o.types = word(x.types, 200);
  if (x.width != null) o.width = Math.round(num(x.width, 0.25, 12, 1) * 20) / 20;
  if (Array.isArray(x.hold)) o.hold = [...new Set(x.hold.map((c: unknown) => word(c, 24)).filter(Boolean))].slice(0, 32) as string[];
  if (x.swipe && typeof x.swipe === 'object') o.swipe = Object.fromEntries(['up', 'down', 'left', 'right'].filter(d => x.swipe[d] != null).map(d => [d, word(x.swipe[d], 24)]));
  if (x.does != null) { const a = actOfId(word(x.does, 60)); if (!a) return no(`WM Keyboard has no key action called ${word(x.does)}.`); if (a.ask) return no(`${a.name} is set in WM Keyboard’s own layout editor.`); o.does = a.id; }
  return o;
}
export function setValue(r: Row, v: unknown): string | number | boolean {
  if (r.u === 'b') return typeof v === 'boolean' ? v : /^(on|true|yes)$/i.test(String(v)) ? true : /^(off|false|no)$/i.test(String(v)) ? false : no(`${r.n} is on or off.`);
  if (r.u === 'c') { const s = String(v).toLowerCase(), o = r.o!.find(o => o[0].toLowerCase() === s || o[1].toLowerCase() === s); return o ? o[0] : no(`${r.n} has no choice called ${word(v)}.`); }
  if (r.u === 'n') { const n = typeof v === 'number' ? v : parseFloat(String(v)), [a, z, step] = r.r!; return isFinite(n) ? +Math.min(z, Math.max(a, a + Math.round((n - a) / step) * step)).toFixed(3) : no(`${r.n} needs a number.`); }
  return no(`${r.n} is set in WM Keyboard.`);
}
/** Turns whatever came back into moves this app knows, or says what is wrong with it. */
export function check(x: any): Move {
  const layer = x?.layer != null ? { layer: layerId(x.layer) } : {};
  switch (x?.do) {
    case 'set': case 'open': { const r = ROW.get(String(x.key)); if (!r) return no(`There is no setting called ${word(x.key)}.`); return x.do === 'open' || r.u === 'o' || r.x ? { do: 'open', key: r.k } : { do: 'set', key: r.k, value: setValue(r, x.value) }; }
    case 'row': return { do: 'row', ...(x.at != null ? { at: Math.round(num(x.at, 1, 8, 8)) } : {}), keys: Array.isArray(x.keys) ? x.keys.slice(0, 32).map(spec) : [], ...layer };
    case 'add': return { do: 'add', row: Math.round(num(x.row, 0, 8, 8)), ...(x.index != null ? { index: Math.round(num(x.index, 1, 33, 33)) } : {}), key: spec(x.key), ...layer };
    case 'key': return { do: 'key', key: word(x.key), set: spec(x.set), ...layer };
    case 'move': return { do: 'move', key: word(x.key), row: Math.round(num(x.row, 0, 9, 8)), ...(x.index != null ? { index: Math.round(num(x.index, 1, 33, 33)) } : {}), ...layer };
    case 'delete': return { do: 'delete', keys: (Array.isArray(x.keys) ? x.keys : [x.keys]).slice(0, 64).map((k: unknown) => word(k)), ...layer };
    case 'theme': { const s = String(x.id).toLowerCase(), t = allThemes(st().doc!).find(t => t.id.toLowerCase() === s || t.name.toLowerCase() === s); return t ? { do: 'theme', id: t.id } : no(`There is no theme called ${word(x.id)}.`); }
    case 'layout': { const s = String(x.id).toLowerCase(), l = allLayouts(st().doc!).find(l => l.id.toLowerCase() === s || l.name.toLowerCase() === s); return l ? { do: 'layout', id: l.id } : no(`There is no layout called ${word(x.id)}.`); }
    case 'colour': { const p = COLOURS.find(p => p.id === x.part), f = p?.f.find(f => f[1].toLowerCase() === String(x.which ?? '').toLowerCase()) ?? p?.f[0]; return p && f && /^#[0-9a-f]{6}$/i.test(x.colour) ? { do: 'colour', part: p.id, which: f[1], colour: x.colour.toLowerCase() } : no('A colour in the answer was not clear.'); }
    case 'shape': return { do: 'shape', ...(x.corners != null ? { corners: Math.round(num(x.corners, 0, 28, 8)) } : {}), ...(x.edge != null ? { edge: Math.round(num(x.edge, 0, 4, 0) * 2) / 2 } : {}), ...(['ROUNDED', 'SHARP', 'PILL', 'SQUIRCLE', 'CIRCLE', 'CUT', 'HEXAGON', 'OVAL'].includes(x.shape) ? { shape: x.shape } : {}) };
    default: return no('Part of the answer was something this app can’t do.');
  }
}

// ---- finding a key: by what it shows, by what it does, or by place, as r2k3 (row 2, key 3; r0 is the number row)
export const nowLayer = (layer = st().layer): Layer => view(st().doc!, layoutNow(st().doc!, st().layoutId), layer).layer;
export function findKey(l: Layer, name: string): string | undefined {
  const p = /^r(\d)k(\d+)$/i.exec(name); if (p) { const r = +p[1] - 1, i = +p[2] - 1; return (r < 0 ? l.numberRow : l.rows[r])?.[i] ? addr(r, i) : undefined; }
  const all: [string, Key][] = [...l.rows.flatMap((r, n) => r.map((k, i) => [addr(n, i), k] as [string, Key])), ...(l.numberRow ?? []).map((k, i) => [addr(-1, i), k] as [string, Key])], s = name.toLowerCase();
  return (all.find(([, k]) => k.label === name) ?? all.find(([, k]) => k.label?.toLowerCase() === s) ?? all.find(([, k]) => k.action.type === s || ACTIONS.find(a => a.id === s && JSON.stringify(a.action) === JSON.stringify(k.action))))?.[0];
}
export const must = (l: Layer, name: string) => findKey(l, name) ?? no(`There is no ${name} key on this layer.`);
export const keyAt = (l: Layer, a: string): Key | undefined => { const [r, i] = cell(a); return (r < 0 ? l.numberRow : l.rows[r])?.[i]; };
function wear(k: Key, s: KeySpec) {
  if (s.does) { const a = actOfId(s.does)!; k.action = JSON.parse(JSON.stringify(a.action)); if (a.id !== 'text') { k.label = LABEL[a.id] ?? ''; k.output = null; } }
  if (s.shows != null) k.label = s.shows; if (s.types != null) k.output = s.types && s.types !== k.label ? s.types : null;
  if (s.width != null) k.width = s.width; if (s.hold) k.longPress = [...s.hold]; if (s.swipe) { const f: Obj = { ...k.flick }; for (const [d, v] of Object.entries(s.swipe)) if (v) f[d] = v; else delete f[d]; k.flick = f; }
}
const plain = (s: KeySpec): Partial<Key> => { const k: any = { label: '', output: null, width: 1, action: { type: 'text' }, longPress: [], flick: {} }; wear(k, s); return k; };

// ---- doing it
/** True when things are already the way this move would leave them. */
export function already(m: Move): boolean {
  const s = st(), d = s.doc!;
  if (m.do === 'set') { const r = ROW.get(m.key)!, f = themed(d, r) ? THEMED[r.k] : ''; return (f ? themeNow(d, s.themeId)[f] : valOf(d, r)) === m.value; }
  return m.do === 'theme' ? s.themeId === m.id && (d.settings.keyboard_theme_id?.value ?? activeTheme(d)) === m.id : m.do === 'layout' && activeLayout(d) === m.id && s.layoutId === m.id;
}
function one(m: Move) {
  if (already(m)) return;
  if ('layer' in m && m.layer && m.layer !== st().layer) st().set({ layer: m.layer, sel: [] });
  const l = nowLayer();
  switch (m.do) {
    case 'set': { const r = ROW.get(m.key)!, f = themed(st().doc!, r) ? THEMED[r.k] : ''; if (f && typeof m.value === 'number') editTheme(t => { t[f] = m.value; }); else setRow(r, m.value); return; }
    case 'open': return;
    case 'row': { if (l.rows.length >= 8) return no('This layer already has 8 rows, the most WM Keyboard allows.');
      const at = Math.min((m.at ?? l.rows.length + 1) - 1, l.rows.length), ks = m.keys?.length ? m.keys : [null];
      return editLayer(x => { const h = Array.isArray(x.rowHeights) && x.rowHeights.length === x.rows.length ? x.rowHeights as unknown[] : null; ks.forEach((k, i) => insertKey(x, x.rows.length - (i ? 1 : 0), i, k ? plain(k) : {})); if (h) h.splice(at, 0, h[h.length - 1]); x.rows.splice(at, 0, x.rows.pop()!); return [addr(at, 0)]; }); }
    case 'add': { const r = Math.min(m.row - 1, l.rows.length - 1), n = (r < 0 ? l.numberRow ?? [] : l.rows[r]).length; if (n >= 32) return no('That row already has 32 keys, the most WM Keyboard allows.'); return editLayer(x => insertKey(x, r, Math.min((m.index ?? n + 1) - 1, n), plain(m.key))); }
    case 'key': { const a = must(l, m.key); return editLayer(x => { wear(keyAt(x, a)!, m.set); return [a]; }); }
    case 'move': { const a = must(l, m.key), r = Math.min(m.row - 1, l.rows.length), n = (r < 0 ? l.numberRow ?? [] : l.rows[r] ?? []).length; return editLayer(x => moveKeys(x, [a], r, Math.min((m.index ?? n + 1) - 1, n))); }
    case 'delete': { const as = [...new Set(m.keys.map(k => must(l, k)))]; return editLayer(x => { remove(x, as); return []; }); }
    case 'theme': return pickTheme(m.id);
    case 'layout': pickLayout(m.id); return st().set({ layoutId: m.id, sel: [], layer: 'letters' });
    case 'colour': { const f = COLOURS.find(p => p.id === m.part)!.f.find(f => f[1] === m.which)![0]; return editTheme(t => { t[f] = argb(m.colour, 255); if (m.part === 'edge' && !t.keyBorderWidthDp) t.keyBorderWidthDp = 1.5; }); }
    case 'shape': return editTheme(t => { if (m.shape) t.keyShape = m.shape; if (m.corners != null) t.keyCornerRadiusDp = m.corners; if (m.edge != null) { t.keyBorderWidthDp = m.edge; if (t.keyBorderColor == null) t.keyBorderColor = t.keyText; } });
  }
}
/** Does every move as one step you can undo. If one can't be done, none are, and it says why. */
export function run(moves: Move[]): string {
  const s = st(), before = { doc: s.doc, past: s.past, future: s.future, layoutId: s.layoutId, themeId: s.themeId, layer: s.layer, sel: s.sel };
  s.beginGroup();
  try { moves.forEach(one); st().endGroup(); return ''; }
  catch (e) { useStore.setState({ ...before, drag: null, group: false }); return (e as Error).message; }
}

// ---- saying it
const keyName = (k: string) => { const p = /^r(\d)k(\d+)$/i.exec(k); if (p) { const f = keyAt(nowLayer(), addr(+p[1] - 1, +p[2] - 1)); return f?.label?.trim() ? `the ${f.label} key` : `key ${p[2]} on ${+p[1] ? `row ${p[1]}` : 'the number row'}`; } return `the ${actOfId(k.toLowerCase())?.name.toLowerCase() ?? k} key`; };
const looks = (s: KeySpec) => [s.does && `does ${actOfId(s.does)!.name}`, s.shows != null && (s.shows ? `shows ${s.shows}` : 'has no label'), s.types && `types ${s.types}`, s.width != null && `is ${s.width} wide`, s.hold && (s.hold.length ? `gives ${s.hold.join(' ')} on a hold` : 'has no hold characters'), s.swipe && Object.entries(s.swipe).map(([d, v]) => v ? `types ${v} on a swipe ${d}` : `has no swipe ${d}`).join(', ')].filter(Boolean).join(', ');
const on = (m: { layer?: string }) => (m.layer && m.layer !== 'letters' ? ` on ${layerNames(layoutNow(st().doc!, st().layoutId)).find(x => x[0] === m.layer)?.[1] ?? m.layer}` : '');
export function tell(m: Move): string {
  switch (m.do) {
    case 'set': { const r = ROW.get(m.key)!; return r.u === 'b' ? `Turn ${m.value ? 'on' : 'off'} ${r.n}` : `Set ${r.n} to ${sayValue(r, m.value)}`; }
    case 'open': return `Open ${ROW.get(m.key)!.n} in WM Keyboard, which is where it’s set`;
    case 'row': return `Add a row ${m.at ? `as row ${m.at}` : 'at the bottom'}${on(m)}${m.keys?.length ? `: ${m.keys.map(k => k.shows || (k.does ? actOfId(k.does)!.name : 'blank')).join(' ')}` : ', with one blank key to start it'}`;
    case 'add': return `Add a key to ${m.row ? `row ${m.row}` : 'the number row'}${on(m)} that ${looks(m.key) || 'is blank'}`;
    case 'key': return `Change ${keyName(m.key)}${on(m)}: it ${looks(m.set)}`;
    case 'move': return `Move ${keyName(m.key)} to ${m.row ? `row ${m.row}` : 'the number row'}${m.index ? `, place ${m.index}` : ''}${on(m)}`;
    case 'delete': return `Delete ${m.keys.map(keyName).join(', ')}${on(m)}`;
    case 'theme': return `Use the theme ${allThemes(st().doc!).find(t => t.id === m.id)?.name ?? THEMES[0].name}`;
    case 'layout': return `Use the layout ${allLayouts(st().doc!).find(l => l.id === m.id)?.name}`;
    case 'colour': return `Make ${COLOURS.find(p => p.id === m.part)!.name}: ${m.which.toLowerCase()} ${m.colour}`;
    case 'shape': return [m.shape && `Make the keys ${m.shape.toLowerCase()}`, m.corners != null && `Round the corners by ${m.corners}`, m.edge != null && `Make the edges ${m.edge} thick`].filter(Boolean).join('. ') || 'Leave the key shape alone';
  }
}
