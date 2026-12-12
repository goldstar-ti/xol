// file: src/ui/registry.tsx
// Every card on the one canvas. A later package replaces an entry's render and keeps its id.
import type { ReactNode } from 'react';
import { cur, type useStore } from '../lib/store';
import type { Doc } from '../lib/types';
import { Widget } from './Canvas';
import { LayoutList } from './LayoutList';
import { KeyboardCard } from './KeyboardCard';
import { KeysTable } from './KeysTable';
import { Landscape } from './Landscape';
import { OtherLayers } from './OtherLayers';
import { Outline, Widgets, YourData } from './Rail';
import { RowsEditor } from './RowsEditor';
import { SelectedKeys } from './SelectedKeys';
import { SettingsBrowser } from './SettingsBrowser';
import { ThemePanel, ThemePreview } from './ThemeEditor';
import { Corners } from './widgets/Corners';
import { KeyStates } from './widgets/KeyStates';
import { NumberRow } from './widgets/NumberRow';
import { Spacing } from './widgets/Spacing';
import { Timing } from './widgets/Timing';

type S = ReturnType<typeof useStore.getState>;
export type Entry = {
  id: string; title: string; group: string; shown: boolean; when(d: Doc): boolean; heading?(s: S): string | undefined;
  w: number; h: number; minW: number; minH: number; render(): ReactNode;
};
const config = (d: Doc) => d.kind === 'config', always = () => true, layouts = (d: Doc) => d.layouts.length > 0, themes = (d: Doc) => d.themes.length > 0;
const card = (id: string, title: string, group: string, size: [number, number, number, number], when: Entry['when'], render: Entry['render'], heading?: Entry['heading']): Entry =>
  ({ id, title, group, shown: true, when, heading, w: size[0], h: size[1], minW: size[2], minH: size[3], render });

export const REGISTRY: Entry[] = [
  card('outline', 'Outline', 'Panels', [240, 420, 240, 160], always, () => <Outline />),
  card('widgets', 'Widgets', 'Panels', [240, 600, 240, 160], always, () => <Widgets entries={REGISTRY} />),
  card('your-data', 'Your data', 'Panels', [240, 212, 240, 120], always, () => <YourData />),
  card('layouts', 'Layouts', 'Layout', [340, 420, 260, 200], always, () => <LayoutList />),
  card('rows', 'Rows and toolbar', 'Layout', [340, 520, 260, 200], config, () => <div className="ng-scroll xo-fill"><RowsEditor /></div>),
  card('keyboard', 'Keyboard', 'Layout', [1216, 731, 360, 260], layouts, () => <KeyboardCard />, s => cur(s).layout?.name),
  card('keys', 'Keys', 'Keys', [740, 954, 360, 200], layouts, () => <KeysTable />),
  card('other-layers', 'Other layers', 'Keys', [740, 736, 260, 160], layouts, () => <OtherLayers />),
  card('landscape', 'Landscape', 'Layout', [424, 215, 260, 120], layouts, () => <Landscape />),
  card('selected-keys', 'Selected keys', 'Keys', [424, 779, 260, 200], layouts, () => <SelectedKeys />),
  card('theme-preview', 'Theme preview', 'Theme', [820, 560, 360, 260], themes, () => <ThemePreview />, s => cur(s).theme?.name),
  card('theme-panel', 'Theme properties', 'Theme', [340, 560, 260, 200], themes, () => <ThemePanel />),
  card('corners', 'Corners', 'Layout', [424, 167, 300, 120], config, () => <Corners />),
  card('spacing', 'Spacing', 'Layout', [424, 165, 300, 120], config, () => <Spacing />),
  card('number-row', 'Number row', 'Layout', [424, 137, 300, 100], config, () => <NumberRow />),
  card('key-states', 'Key states', 'Theme', [424, 153, 300, 120], themes, () => <KeyStates />),
  card('timing', 'Timing', 'Typing feel', [600, 374, 480, 260], config, () => <Timing />),
  card('settings', 'Settings', 'Typing feel', [1100, 620, 480, 260], config, () => <SettingsBrowser />),
];

export const titleOf = (e: Entry, s: S) => e.heading?.(s) ?? e.title;

export const cards = (s: S) => REGISTRY.filter(e => s.doc && e.when(s.doc)).map(e =>
  <Widget key={e.id} id={e.id} title={titleOf(e, s)} hidden={!e.shown} w={e.w} h={e.h} minW={e.minW} minH={e.minH}>{() => e.render()}</Widget>);
