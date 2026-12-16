// Help for an id that has no generated entry yet: built from the key bridge (help.map.json) and the app's own text (manual/settings-links.json).
// Both files load on first use, so neither enters the main chunk. Once an area file holds the entry, findEntry returns it and this stops being used.
import { areaNames, loadArea } from './help';
import type { Entry } from './helptypes';
import { label } from '../ui/Field';

export type MapEntry = { cls: string; title: string; res?: string; route?: string; path?: string[]; since?: string; manual?: string };
export type LinkRow = { name: string; description?: string; help?: string };
export type CardRow = { id: string; title: string; advice: string; fields: { f: string; title: string }[] };
export type Found = { entry: Entry; fallback: boolean; area: string };

const KINDS = { setting: 'setting', theme: 'theme', key: 'key', action: 'action', card: 'card' } as const;
const BASIS = "The app's own description; no help has been written for this setting yet.";

const pageOf = (m?: string) => { const x = /^page:([^#]+)(?:#(.*))?$/.exec(m ?? ''); return x ? [{ page: x[1], anchor: x[2] ?? '' }] : []; };

export function buildFallback(id: string, m?: MapEntry, row?: LinkRow, card?: CardRow): Entry {
  const [head, ...rest] = id.split(':'), name = rest.join(':'), kind = KINDS[head as keyof typeof KINDS] ?? 'setting';
  const said = row?.description ? `${row.description.replace(/\.?$/, '.')} ` : '';
  const summary = kind === 'card' ? [card?.advice, card?.fields.length && `It sets ${card.fields.map(f => f.title).join(', ')}.`, 'No full help has been written for this card yet.'].filter(Boolean).join(' ')
    : kind !== 'setting' || !m
    ? `No help has been written for this ${kind === 'setting' ? 'setting' : `${kind} field`} yet. Open the Manual from the Help group to look it up.`
    : m.cls === 'internal' ? `${said}The phone writes this setting itself, so you do not normally change it.`
    : m.cls === 'credential' ? `${said}This setting holds a credential. Its value is never shown in help.`
    : `${said}No further help has been written for this setting yet.`;
  return {
    id, title: kind === 'setting' && m ? m.title : card?.title ?? label(name), kind, summary, tryIt: '', technical: kind === 'setting' ? row?.help ?? '' : '',
    path: m?.path ?? [], route: m?.route ?? null, since: m?.since ?? null, depends: [], affects: [], manual: pageOf(m?.manual), shots: [],
    status: 'draft', confirmed: true, basis: BASIS, sourceHash: '',
  };
}

let cards: Promise<CardRow[]> | undefined, map: Promise<Record<string, MapEntry>> | undefined, links: Promise<Map<string, LinkRow>> | undefined;
const loadMap = () => map ??= import('../schema/help.map.json').then(m => m.default as unknown as Record<string, MapEntry>);
const loadLinks = () => links ??= import('../../manual/settings-links.json').then(m => new Map((m.default as LinkRow[]).map(r => [r.name, r])));

const loadCards = () => cards ??= import('../schema/help.cards.json').then(m => m.default as CardRow[]);

export const mapEntry = async (key: string): Promise<MapEntry | undefined> => (await loadMap())[key];
export const classes = async () => new Set(Object.entries(await loadMap()).filter(([, m]) => m.cls === 'internal').map(([k]) => k));

export async function fallback(id: string): Promise<Entry> {
  if (id.startsWith('card:')) return buildFallback(id, undefined, undefined, (await loadCards()).find(c => c.id === id.slice(5)));
  if (!id.startsWith('setting:')) return buildFallback(id);
  const m = (await loadMap())[id.slice(8)];
  return buildFallback(id, m, m?.res ? (await loadLinks()).get(m.res) : undefined);
}

const found = new Map<string, Promise<Found>>();
export function findEntry(id: string): Promise<Found> {
  if (!found.has(id)) found.set(id, (async () => {
    for (const a of areaNames()) { const entry = (await loadArea(a)).find(e => e.id === id); if (entry) return { entry, fallback: false, area: a }; }
    return { entry: await fallback(id), fallback: true, area: 'fallback' };
  })());
  return found.get(id)!;
}
