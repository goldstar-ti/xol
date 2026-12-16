// file: src/ui/registry.tsx
// Every card on the one canvas. A later package replaces an entry's render and keeps its id.
import type { ReactNode } from 'react';
import { ADVICE } from '../lib/advice';
import { usePreview } from '../lib/preview';
import { cur, type useStore } from '../lib/store';
import type { Doc } from '../lib/types';
import { Widget } from './Canvas';
import { useConfirm } from './Confirm';
import { DataViewer } from './DataViewer';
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
import { HelpReview } from './help/HelpReview';
import { ManualReader } from './help/ManualReader';
import { IconBtn } from './wb';
import { AutoTheme, FIELDS as AUTO } from './widgets/AutoTheme';
import { BackgroundImage, FIELDS as PHOTO } from './widgets/BackgroundImage';
import { Borders, FIELDS as BORDERS } from './widgets/Borders';
import { Corners, FIELDS as CORNERS } from './widgets/Corners';
import { Decals, FIELDS as DECALS } from './widgets/Decals';
import { Fonts, FIELDS as FONTS } from './widgets/Fonts';
import { Gradient, FIELDS as GRADIENT } from './widgets/Gradient';
import { KeyPress, FIELDS as KEY_PRESS } from './widgets/KeyPress';
import { LookSwitches, FIELDS as LOOKS } from './widgets/LookSwitches';
import { Shades, FIELDS as SHADES } from './widgets/Shades';
import { Cursor, FIELDS as CURSOR } from './widgets/Cursor';
import { Glide, FIELDS as GLIDE } from './widgets/Glide';
import { Handwriting, FIELDS as PEN } from './widgets/Handwriting';
import { KeySound, FIELDS as SOUND } from './widgets/KeySound';
import { Trackpad, FIELDS as TRACKPAD } from './widgets/Trackpad';
import { Voice, FIELDS as VOICE } from './widgets/Voice';
import { Distances, FIELDS as DISTANCES } from './widgets/Distances';
import { KeyPopup, FIELDS as POPUP } from './widgets/KeyPopup';
import { KeyStates, FIELDS as STATES } from './widgets/KeyStates';
import { NumberRow, FIELDS as NUMBER_ROW } from './widgets/NumberRow';
import { PanelHeights, FIELDS as PANELS } from './widgets/PanelHeights';
import { Placement, FIELDS as PLACEMENT } from './widgets/Placement';
import { Spacing, FIELDS as SPACING } from './widgets/Spacing';
import { Timing, FIELDS as TIMING } from './widgets/Timing';
import { Toolbar, FIELDS as TOOLBAR } from './widgets/Toolbar';
import { EmojiPanel, FIELDS as EMOJI } from './widgets/EmojiPanel';
import { FloatingButton, FIELDS as FLOATING } from './widgets/FloatingButton';
import { Grids, FIELDS as GRIDS } from './widgets/Grids';
import { SuggestionBar, FIELDS as SUGGESTIONS } from './widgets/SuggestionBar';
import { showCards } from '../lib/showme';

type S = ReturnType<typeof useStore.getState>;
export type Entry = {
  id: string; title: string; group: string; shown: boolean; when(d: Doc): boolean; heading?(s: S): string | undefined;
  w: number; h: number; minW: number; minH: number; render(): ReactNode; fields?: string[];
};
const config = (d: Doc) => d.kind === 'config', always = () => true, layouts = (d: Doc) => d.layouts.length > 0, themes = (d: Doc) => d.themes.length > 0;
const card = (id: string, title: string, group: string, size: [number, number, number, number], when: Entry['when'], render: Entry['render'], heading?: Entry['heading']): Entry =>
  ({ id, title, group, shown: true, when, heading, w: size[0], h: size[1], minW: size[2], minH: size[3], render });
const fit = (fields: string[], e: Entry): Entry => ({ ...e, fields });

export const REGISTRY: Entry[] = [
  card('outline', 'Outline', 'Panels', [240, 420, 240, 160], always, () => <Outline />),
  card('widgets', 'Widgets', 'Panels', [240, 600, 240, 160], always, () => <Widgets entries={REGISTRY} />),
  card('your-data', 'Your data', 'Panels', [240, 212, 240, 120], always, () => <YourData />),
  { ...card('data-viewer', 'Personal data', 'Panels', [480, 420, 300, 160], config, () => <DataViewer />), shown: false },
  { ...card('help-review', 'Help review', 'Panels', [900, 560, 480, 260], always, () => <HelpReview />), shown: false },
  { ...card('manual', 'Manual', 'Panels', [900, 700, 480, 260], always, () => <div className="xo-bleed"><ManualReader /></div>), shown: false },
  card('layouts', 'Layouts', 'Layout', [340, 420, 260, 200], always, () => <LayoutList />),
  card('rows', 'Rows and toolbar', 'Layout', [340, 520, 260, 200], config, () => <div className="xo-scroll xo-fill"><RowsEditor /></div>),
  card('keyboard', 'Keyboard', 'Layout', [1216, 731, 360, 260], layouts, () => <KeyboardCard />, s => cur(s).layout?.name),
  card('keys', 'Keys', 'Keys', [740, 954, 360, 200], layouts, () => <KeysTable />),
  card('other-layers', 'Other layers', 'Keys', [740, 736, 260, 160], layouts, () => <OtherLayers />),
  card('landscape', 'Landscape', 'Layout', [424, 215, 260, 120], layouts, () => <Landscape />),
  card('selected-keys', 'Selected keys', 'Keys', [424, 779, 260, 200], layouts, () => <SelectedKeys />),
  card('theme-preview', 'Theme preview', 'Theme', [820, 560, 360, 260], themes, () => <ThemePreview />, s => cur(s).theme?.name),
  card('theme-panel', 'Theme properties', 'Theme', [340, 560, 260, 200], themes, () => <ThemePanel />),
  fit(CORNERS, card('corners', 'Corners', 'Layout', [424, 167, 300, 120], config, () => <Corners />)),
  fit(SPACING, card('spacing', 'Spacing', 'Layout', [424, 165, 300, 120], config, () => <Spacing />)),
  fit(NUMBER_ROW, card('number-row', 'Number row', 'Layout', [424, 137, 300, 100], config, () => <NumberRow />)),
  fit(STATES, card('key-states', 'Key states', 'Theme', [424, 153, 300, 120], themes, () => <KeyStates />)),
  fit(TIMING, card('timing', 'Timing', 'Typing feel', [600, 374, 480, 260], config, () => <Timing />)),
  fit(PLACEMENT, card('placement', 'Placement', 'Layout', [600, 447, 480, 260], config, () => <Placement />)),
  fit(POPUP, card('key-popup', 'Key popup', 'Keys', [600, 338, 480, 260], config, () => <KeyPopup />)),
  fit(TOOLBAR, card('toolbar', 'Toolbar', 'Layout', [600, 282, 480, 260], config, () => <Toolbar />)),
  fit(DISTANCES, card('distances', 'Distances', 'Keys', [600, 282, 480, 260], config, () => <Distances />)),
  fit(CURSOR, card('cursor-control', 'Cursor control', 'Keys', [600, 318, 480, 260], config, () => <Cursor />)),
  fit(PANELS, card('panel-heights', 'Panel heights', 'Layout', [600, 320, 480, 260], config, () => <PanelHeights />)),
  fit(GLIDE, card('glide-typing', 'Glide typing', 'Typing feel', [600, 450, 480, 260], config, () => <Glide />)),
  fit(TRACKPAD, card('trackpad', 'Trackpad', 'Typing feel', [600, 290, 480, 260], config, () => <Trackpad />)),
  fit(SOUND, card('sound-and-haptics', 'Key sound and haptics', 'Typing feel', [600, 280, 480, 260], config, () => <KeySound />)),
  fit(PEN, card('handwriting', 'Handwriting pen', 'Typing feel', [600, 310, 480, 260], config, () => <Handwriting />)),
  { ...fit(VOICE, card('voice-input', 'Voice input', 'Typing feel', [600, 364, 480, 260], config, () => <Voice />)), shown: false },
  fit(AUTO, card('auto-theme', 'Auto theme', 'Theme', [600, 234, 480, 200], config, () => <AutoTheme />)),
  fit(GRADIENT, card('gradient', 'Gradient', 'Theme', [600, 274, 480, 200], themes, () => <Gradient />)),
  fit(DECALS, card('decals', 'Decals', 'Theme', [600, 308, 480, 200], themes, () => <Decals />)),
  fit(PHOTO, card('background-image', 'Background image', 'Theme', [600, 324, 480, 200], themes, () => <BackgroundImage />)),
  fit(KEY_PRESS, card('key-press-effect', 'Key press effect', 'Theme', [600, 364, 480, 200], themes, () => <KeyPress />)),
  fit(FONTS, card('fonts', 'Fonts', 'Theme', [600, 324, 480, 200], config, () => <Fonts />)),
  fit(BORDERS, card('borders-and-elevation', 'Borders and elevation', 'Theme', [600, 278, 480, 200], themes, () => <Borders />)),
  fit(SHADES, card('shades-and-tints', 'Shades and tints', 'Theme', [600, 264, 480, 200], config, () => <Shades />)),
  { ...fit(LOOKS, card('look-switches', 'Look switches', 'Theme', [600, 368, 480, 200], config, () => <LookSwitches />)), shown: false },
  fit(FLOATING, card('floating-button', 'Floating button', 'Panels', [600, 294, 480, 200], config, () => <FloatingButton />)),
  fit(EMOJI, card('emoji-panel', 'Emoji panel', 'Panels', [600, 300, 480, 200], config, () => <EmojiPanel />)),
  fit(SUGGESTIONS, card('suggestion-bar', 'Suggestion bar', 'Panels', [600, 286, 480, 200], config, () => <SuggestionBar />)),
  fit(GRIDS, card('grids', 'Grids', 'Panels', [600, 328, 480, 200], config, () => <Grids />)),
  card('settings', 'Settings', 'Typing feel', [1100, 620, 480, 260], config, () => <SettingsBrowser entries={REGISTRY} />),
];

showCards.of = f => REGISTRY.find(e => e.fields?.includes(f));

export const titleOf = (e: Entry, s: S) => e.heading?.(s) ?? e.title;

// The reset button every card with `fields` gets: after a confirmation it clears those fields in one edit.
function ResetBtn({ title, fields }: { title: string; fields: string[] }) {
  const p = usePreview(), [dialog, ask] = useConfirm(), used = fields.some(f => p.get(f).from === 'yours');
  const go = async () => { if (await ask({ title: `Reset ${title}?`, message: `This removes your values for ${title.toLowerCase()} so the phone's own defaults apply again.`, save: 'Reset values' }) === 'save') p.clear(fields); };
  return <>{dialog}<IconBtn bare icon="reset" label={`Reset ${title}`} hint={used ? undefined : `${title} already uses the defaults`} disabled={!used} onClick={go} /></>;
}

export const cards = (s: S) => REGISTRY.filter(e => s.doc && e.when(s.doc)).map(e =>
  <Widget key={e.id} id={e.id} title={titleOf(e, s)} hidden={!e.shown} advice={ADVICE[e.id]} w={e.w} h={e.h} minW={e.minW} minH={e.minH} actions={e.fields && <ResetBtn title={e.title} fields={e.fields} />}>{() => e.render()}</Widget>);
