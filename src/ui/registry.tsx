// file: src/ui/registry.tsx
// Every card on the one canvas. A later package replaces an entry's render and keeps its id.
import type { ReactNode } from 'react';
import { cur, type useStore } from '../lib/store';
import type { Doc } from '../lib/types';
import { Widget } from './Canvas';
import { LayoutList } from './LayoutList';
import { PanelCard, PreviewCard, SelectCard } from './LayoutEditor';
import { Outline, Widgets, YourData } from './Rail';
import { RowsEditor } from './RowsEditor';
import { SettingsBrowser } from './SettingsBrowser';
import { ThemePanel, ThemePreview } from './ThemeEditor';

type S = ReturnType<typeof useStore.getState>;
export type Entry = {
  id: string; title: string; group: string; shown: boolean; when(d: Doc): boolean; heading?(s: S): string | undefined;
  w: number; h: number; minW: number; minH: number; render(): ReactNode;
};
const always = () => true, layouts = (d: Doc) => d.layouts.length > 0, themes = (d: Doc) => d.themes.length > 0;
const card = (id: string, title: string, group: string, size: [number, number, number, number], when: Entry['when'], render: Entry['render'], heading?: Entry['heading']): Entry =>
  ({ id, title, group, shown: true, when, heading, w: size[0], h: size[1], minW: size[2], minH: size[3], render });

export const REGISTRY: Entry[] = [
  card('outline', 'Outline', 'Panels', [240, 420, 240, 160], always, () => <Outline />),
  card('widgets', 'Widgets', 'Panels', [240, 600, 240, 160], always, () => <Widgets entries={REGISTRY} />),
  card('your-data', 'Your data', 'Panels', [240, 212, 240, 120], always, () => <YourData />),
  card('layouts', 'Layouts', 'Layout', [340, 420, 260, 200], always, () => <LayoutList />),
  card('rows', 'Rows and toolbar', 'Layout', [340, 520, 260, 200], d => d.kind === 'config', () => <div className="ng-scroll xo-fill"><RowsEditor /></div>),
  card('preview', 'Layout preview', 'Layout', [820, 620, 360, 260], layouts, () => <PreviewCard />, s => cur(s).layout?.name),
  card('panel', 'Properties', 'Keys', [340, 620, 260, 200], layouts, () => <PanelCard />),
  card('select', 'Select', 'Keys', [160, 300, 160, 160], layouts, () => <SelectCard />),
  card('theme-preview', 'Theme preview', 'Theme', [820, 560, 360, 260], themes, () => <ThemePreview />, s => cur(s).theme?.name),
  card('theme-panel', 'Theme properties', 'Theme', [340, 560, 260, 200], themes, () => <ThemePanel />),
  card('settings', 'Settings', 'Typing feel', [1100, 620, 480, 260], d => d.kind === 'config', () => <SettingsBrowser />),
];

export const titleOf = (e: Entry, s: S) => e.heading?.(s) ?? e.title;

export const cards = (s: S) => REGISTRY.filter(e => s.doc && e.when(s.doc)).map(e =>
  <Widget key={e.id} id={e.id} title={titleOf(e, s)} hidden={!e.shown} w={e.w} h={e.h} minW={e.minW} minH={e.minH}>{() => e.render()}</Widget>);
