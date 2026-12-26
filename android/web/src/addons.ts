// Every add-on WM Keyboard can fetch and every tool it has, for the screen that turns them on and off.
// Add-ons: [id, group, name, what it is, size in kB]. An id is the repository's place in WM Keyboard's own list and the add-on's id there; v/ is a vocabulary pack and d/ a dictionary.
import type { Doc, Pref } from './core/types';
import data from './data/addons.json';

export type Addon = [id: string, group: string, name: string, about: string, kb: number];
export type Tool = [id: string, group: string, name: string, bundle: string];
export const ADDONS = data.addons as unknown as Addon[], TOOLS = data.tools as unknown as Tool[], BUNDLES = data.bundles;
/** Theme packs to pick by hand, and never part of Download all: a list of hundreds of themes is slow to scroll. [id, name, what is in it, size in kB, themes] */
export type More = [id: string, name: string, about: string, kb: number, n: number];
export const MORE = data.more as unknown as More[];
/** How an add-on stands on the phone. s: none, waiting, going, here or failed. on: in use. */
export type Has = { s: 'none' | 'waiting' | 'going' | 'here' | 'failed'; p?: number; on?: boolean; why?: string };
/** one: only one can be in use at a time. types: it changes what you type, so it is shown first. */
/** set: being in use is one of the keyboard's settings, so it is saved and brought back with them. always: there as soon as it is downloaded, with no switch. */
export type Group = { id: string; tab: Tab; n: string; about: string; icon: string; one?: boolean; types?: boolean; set?: boolean; always?: boolean };
export type Tab = 'words' | 'looks' | 'sounds' | 'plug' | 'tools';
export const TABS: [Tab, string][] = [['words', 'Words'], ['looks', 'Looks'], ['sounds', 'Sounds'], ['plug', 'Plugins'], ['tools', 'Tools']];
export const GROUPS: Group[] = [
  { id: 'snip', tab: 'words', n: 'Shortcuts', about: 'These change what you type: brb becomes be right back', icon: 'snip', types: true },
  { id: 'lists', tab: 'words', n: 'Word lists', about: 'These change what you type: their words join suggestions and corrections', icon: 'text', types: true },
  { id: 'dict', tab: 'words', n: 'Dictionaries', about: 'Meanings with no internet', icon: 'dict', set: true },
  { id: 'vocab', tab: 'words', n: 'Vocabulary', about: 'Words to learn. Each word you type from a pack can be marked', icon: 'vocab' },
  { id: 'themes', tab: 'looks', n: 'Themes', about: 'One in use at a time', icon: 'looks', one: true, set: true },
  { id: 'icons', tab: 'looks', n: 'Icons', about: 'One set in use at a time', icon: 'toolbox', one: true, set: true },
  { id: 'fonts', tab: 'looks', n: 'Letters', about: 'One font in use at a time', icon: 'fancy', one: true, set: true },
  { id: 'emoji', tab: 'looks', n: 'Emoji', about: 'One style in use at a time', icon: 'emoji', one: true, set: true },
  { id: 'stick', tab: 'looks', n: 'Stickers', about: 'On the stickers panel once downloaded', icon: 'stickers', always: true },
  { id: 'layouts', tab: 'looks', n: 'Layouts', about: 'Ready under Layouts. None joins your language key until you add it', icon: 'rows', one: true, set: true },
  { id: 'sounds', tab: 'sounds', n: 'Key sounds', about: 'One in use at a time', icon: '_feel', one: true, set: true },
  { id: 'plug', tab: 'plug', n: 'Plugins', about: 'The internet, files, your calendar and your place stay off for each one until you allow them', icon: 'units' },
];
export const TOOL_GROUPS: [string, string][] = [['type', 'Typing and words'], ['look', 'Look things up'], ['ai', 'AI writing'], ['make', 'Make, measure and scan'], ['pics', 'Pictures, files and other devices'], ['shape', 'The keyboard itself'], ['move', 'Edit and move about'], ['phone', 'Phone buttons']];
/** Tools that do nothing until something else is set up, and what. */
export const NEEDS: Record<string, string> = { WEB_SEARCH: 'a search key', IMAGE_SEARCH: 'a search key', MUSIC_ID: 'a key', EMOJI_MIX: 'a source', CUSTOM_LAYOUT: 'a second layout', HOME_ASSISTANT: 'your server', KDE_CONNECT: 'a paired computer', WM_PASS: 'its own app', WM_CHROMA: 'its own app', AI: 'a key or model', AI_REPLY: 'a key or model', REMOTE: 'a paired device' };
/** Edit on the live keyboard sits on this one, and it is the way back to every setting. */
export const HOME_TOOL = 'SETTINGS';

const names = (p?: Pref): string[] => (Array.isArray(p?.value) ? p.value : typeof p?.value === 'string' ? p.value.split(',') : []).filter(Boolean);
/** The tools that are off, whether one by one or with the bundle they belong to. */
export function toolsOff(d: Doc): Set<string> {
  const off = new Set(d.settings.disabled_tools ? names(d.settings.disabled_tools) : ['LEARN_FROM_TEXT', 'SUGGESTION_BAR']), b = d.settings.extensions_enabled ? new Set(names(d.settings.extensions_enabled)) : null;
  if (b) for (const [id, , , bundle] of TOOLS) if (bundle && !b.has(bundle)) off.add(id);
  return off;
}
/** Settings that leave exactly these tools off. Bundles are all turned on, so one switch decides. */
export const settle = (off: Iterable<string>): Record<string, Pref> => ({ disabled_tools: { type: 'string', value: [...off].join(',') }, extensions_enabled: { type: 'stringSet', value: [...BUNDLES] } });
export const mb = (kb: number) => (kb >= 1e6 ? `${(kb / 1e6).toFixed(1)} GB` : kb >= 9950 ? `${Math.round(kb / 1000)} MB` : kb >= 950 ? `${(kb / 1000).toFixed(1)} MB` : `${Math.max(1, kb)} kB`);
export const total = (l: Addon[]) => l.reduce((a, x) => a + x[4], 0);
/** Add-ons whose being on is not one of the settings, and has to be switched by itself. */
const APART = new Set(ADDONS.filter(a => !GROUPS.find(g => g.id === a[1])?.set && !GROUPS.find(g => g.id === a[1])?.always).map(a => a[0]));
export const apart = (id: string) => APART.has(id);
/** Not an add-on: why everything is waiting. */
export const REST = '*';
