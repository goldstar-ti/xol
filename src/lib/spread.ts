// Which keys an edit reaches, and which fields of a key the wizard changed.
import { at, order } from './ops';
import type { Key, Layer, Layout } from './types';

export type Mode = 'one' | 'label' | 'layers' | 'pick';
export const MODES: { id: Mode; text: string }[] = [
  { id: 'one', text: 'This key only' }, { id: 'label', text: 'Every key in this layer with the same label' },
  { id: 'layers', text: 'The same key in every layer of this layout' }, { id: 'pick', text: 'Keys I pick on the drawing' },
];
export type Hit = { layer: string; a: string };

export const keyAt = (l: Layer, a: string): Key | undefined => { const [r, i] = at(a); return (r < 0 ? l.numberRow : l.rows[r])?.[i]; };
// A key with no label is matched by its action type too, so one blank key does not reach every other blank key.
export const sameKey = (a: Key, b: Key) => a.label === b.label && (a.label !== null || a.action.type === b.action.type);

// Same label and same key are matched against `start`, the layout as the run began, so renaming the key does not change which keys match.
export function spread(layout: Layout, layer: string, target: string, mode: Mode, picks: string[] = [], start: Layout = layout): Hit[] {
  const key = start.layers[layer] && keyAt(start.layers[layer], target);
  if (!key || !layout.layers[layer] || !keyAt(layout.layers[layer], target)) return [];
  const here = { layer, a: target }, within = (name: string) => start.layers[name] ? order(start.layers[name]).filter(a => sameKey(keyAt(start.layers[name], a)!, key)).map(a => ({ layer: name, a })) : [];
  if (mode === 'label') return within(layer);
  if (mode === 'layers') return Object.keys(start.layers).flatMap(within);
  if (mode === 'pick') return [here, ...[...new Set(picks)].filter(a => a !== target && keyAt(layout.layers[layer], a)).map(a => ({ layer, a }))];
  return [here];
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const changedFields = (was: Key | undefined, now: Key): string[] =>
  [...new Set([...Object.keys(was ?? {}), ...Object.keys(now)])].filter(f => !same(was?.[f], now[f]));
export function copyFields(to: Key, from: Key | undefined, fields: string[]) {
  for (const f of fields) if (from?.[f] === undefined) delete to[f]; else to[f] = JSON.parse(JSON.stringify(from[f]));
}
