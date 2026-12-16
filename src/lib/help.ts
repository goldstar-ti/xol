// Loads help entries (src/schema/help/<area>.json), manual page trees and the shot index. Each is fetched once and cached.
import { create } from 'zustand';
import type { Entry } from './helptypes';
import { load, save, type State } from './helpreview';
import { range } from './preview';

export type MNode = string | ({ t: string } & Record<string, any>);
export type Page = { path: string; title: string; body: MNode[] };
export type Shot = { id: string; files: { light: string; dark: string }; width: number; height: number };
export type Line = { label: string; text: string };

const BASE = import.meta.env.BASE_URL;
const areaFiles = import.meta.glob('../schema/help/*.json', { import: 'default' }) as Record<string, () => Promise<Record<string, Entry>>>;
const sampleFiles = import.meta.glob('../../fixtures/public/help/*.json', { import: 'default' }) as Record<string, () => Promise<{ entries: Record<string, Entry> }>>;
const sampleOn = () => typeof location !== 'undefined' && /[?&]helpsample\b/.test(location.search);
const name = (f: string) => f.slice(f.lastIndexOf('/') + 1, -5);

export const areaNames = () => [...Object.keys(areaFiles).map(name).filter(n => n !== 'concepts' && n !== 'releases'), ...(sampleOn() && Object.keys(sampleFiles).length ? ['sample'] : [])];

export const loadReleases = () => areaFiles['../schema/help/releases.json']?.() as unknown as Promise<Record<string, string>> ?? Promise.resolve({});

const areas = new Map<string, Promise<Entry[]>>();
export function loadArea(area: string): Promise<Entry[]> {
  const f: Promise<Record<string, Entry>> | undefined = area === 'sample' ? Object.values(sampleFiles)[0]?.()?.then(x => x.entries) : Object.entries(areaFiles).find(([p]) => name(p) === area)?.[1]();
  if (!areas.has(area)) areas.set(area, (f ?? Promise.resolve({} as Record<string, Entry>)).then(o => Object.values(o).filter(e => e && typeof e.id === 'string')));
  return areas.get(area)!;
}

const pages = new Map<string, Promise<Page | undefined>>();
export const loadPage = (path: string) => pages.get(path) ?? pages.set(path, fetch(`${BASE}manual/pages/${path}.json`).then(r => r.ok ? r.json() : undefined, () => undefined)).get(path)!;

let shots: Promise<Map<string, Shot>> | undefined;
export const loadShots = () => shots ??= import('../../manual/shots.json').then(m => new Map((m.default.shots as Shot[]).map(s => [s.id, s])));

// The heading with this id and everything under it, up to the next heading of the same or a higher level. With no anchor, the whole page.
export function sectionOf(body: MNode[], anchor: string): MNode[] {
  const head = (n: MNode) => typeof n !== 'string' && n.t === 'h', i = body.findIndex(n => head(n) && (n as any).id === anchor);
  if (i < 0) return anchor ? [] : body;
  const d = (body[i] as any).d, j = body.findIndex((n, k) => k > i && head(n) && (n as any).d <= d);
  return body.slice(i, j < 0 ? undefined : j);
}

// A setting, key or theme entry id as the field name preview.ts knows it.
export const fieldOf = (id: string) => { const [kind, ...rest] = id.split(':'), n = rest.join(':'); return kind === 'theme' ? `theme.${n}` : kind === 'key' ? `key.${n}` : kind === 'card' ? id : n; };

// The inverse of fieldOf: the help id of a field name preview.ts knows.
export const helpId = (f: string) => f.startsWith('theme.') ? `theme:${f.slice(6)}` : f.startsWith('key.') ? `key:${f.slice(4)}` : `setting:${f}`;

export function rangeText(id: string): string | undefined {
  const r = range(fieldOf(id)) as { min: number | null; max: number | null; step: number; unit?: string } | undefined;
  return r && r.min != null && r.max != null ? `${r.min} to ${r.max}${r.unit ? ` ${r.unit}` : ''}, in steps of ${r.step}` : undefined;
}

export function valueLines(e: Entry): Line[] {
  const r = rangeText(e.id);
  return [
    ...(e.onOff ? [{ label: 'On', text: e.onOff.on }, { label: 'Off', text: e.onOff.off }] : []),
    ...(e.options ?? []).map(o => ({ label: o.name, text: o.meaning })),
    ...(e.values ?? []).map(v => ({ label: v.value, text: v.meaning })),
    ...(r ? [{ label: 'Range', text: r }] : []),
  ];
}

export const useReview = create<{ s: State; set(f: (s: State) => State): void }>(set => ({
  s: load(), set: f => set(x => { const s = f(x.s); save(s); return { s }; }),
}));
