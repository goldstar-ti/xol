// file: src/lib/shortcuts.ts
// One table of keyboard shortcuts and the one window listener that runs it.
import { useDisplay } from './display';
import type { Rect } from './helpplace';
import { openAsk } from './askopen';
import { useHelp } from './helpstate';
import { useStore } from './store';

export type Shortcut = { id: string; keys: string; title: string; code: string; ctrl?: boolean; shift?: boolean; bare?: boolean; always?: boolean; run(): void };
type Press = { code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean; target?: unknown };

const d = () => useDisplay.getState();
const st = () => useStore.getState();
export const hooks = { save: () => {}, find: () => {}, sheet: () => {}, tidy: () => {}, theme: () => {}, wizards: () => {}, manual: () => {}, help: () => {}, helpFor: (() => {}) as (el: Element, avoid?: Rect, focus?: boolean) => void };

export const SHORTCUTS: Shortcut[] = [
  { id: 'undo', keys: 'Ctrl Z', title: 'Undo', code: 'KeyZ', ctrl: true, shift: false, run: () => st().undo() },
  { id: 'redo', keys: 'Ctrl Shift Z', title: 'Redo', code: 'KeyZ', ctrl: true, shift: true, run: () => st().redo() },
  { id: 'redo-y', keys: 'Ctrl Y', title: 'Redo', code: 'KeyY', ctrl: true, run: () => st().redo() },
  { id: 'save', keys: 'Ctrl S', title: 'Save the open file', code: 'KeyS', ctrl: true, always: true, run: () => hooks.save() },
  { id: 'find', keys: 'Ctrl K', title: 'Find a key, a setting or a widget', code: 'KeyK', ctrl: true, always: true, run: () => hooks.find() },
  { id: 'zoom-in', keys: '.', title: 'Zoom in', code: 'Period', shift: false, bare: true, run: () => d().by('zoom', 1) },
  { id: 'zoom-out', keys: ',', title: 'Zoom out', code: 'Comma', shift: false, bare: true, run: () => d().by('zoom', -1) },
  { id: 'zoom-reset', keys: 'm', title: 'Zoom to 100%', code: 'KeyM', shift: false, bare: true, run: () => d().reset('zoom') },
  { id: 'text-up', keys: '>', title: 'Larger text', code: 'Period', shift: true, bare: true, run: () => d().by('text', 1) },
  { id: 'text-down', keys: '<', title: 'Smaller text', code: 'Comma', shift: true, bare: true, run: () => d().by('text', -1) },
  { id: 'text-reset', keys: 'M', title: 'Text to 100%', code: 'KeyM', shift: true, bare: true, run: () => d().reset('text') },
  { id: 'tidy', keys: 'r', title: 'Reset arrangement: fit every card', code: 'KeyR', shift: false, bare: true, run: () => hooks.tidy() },
  { id: 'theme', keys: 't', title: 'Next colour mode', code: 'KeyT', shift: false, bare: true, run: () => hooks.theme() },
  { id: 'wizards', keys: 'w', title: 'Open the wizards', code: 'KeyW', shift: false, bare: true, run: () => hooks.wizards() },
  { id: 'manual', keys: 'g', title: 'Open the manual', code: 'KeyG', shift: false, bare: true, run: () => hooks.manual() },
  { id: 'ask', keys: 'a', title: 'Open the Ask box', code: 'KeyA', shift: false, bare: true, run: openAsk },
  { id: 'hover-help', keys: 'h', title: 'Turn hover help on or off', code: 'KeyH', shift: false, bare: true, run: () => useHelp.getState().setHover(!useHelp.getState().hover) },
  { id: 'help', keys: 'F1', title: 'Open help for the control under the pointer, or the focused one', code: 'F1', shift: false, always: true, run: () => hooks.help() },
  { id: 'sheet', keys: '?', title: 'Keyboard shortcuts', code: 'Slash', shift: true, bare: true, run: () => hooks.sheet() },
];

export const typing = (t: unknown) => { const e = t as HTMLElement | null; return !!e && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName ?? '') || e.isContentEditable === true); };
const dialogOpen = () => typeof document !== 'undefined' && !!document.querySelector('dialog[open]');
// Every entry but Save and Find leaves a text box and an open dialog alone: Ctrl Z there belongs to the box, or to the dialog's own choice.
export const matches = (s: Shortcut, e: Press) => {
  const mod = e.ctrlKey || e.metaKey;
  if (e.code !== s.code || (s.ctrl ?? false) !== mod || (s.shift !== undefined && s.shift !== e.shiftKey)) return false;
  if (!s.always && (typing(e.target) || dialogOpen())) return false;
  return !s.bare || (!mod && !e.altKey);
};
export const find = (e: Press) => SHORTCUTS.find(s => matches(s, e));

export function listen() {
  const key = (e: KeyboardEvent) => { const s = find(e); if (!s) return; e.preventDefault(); s.run(); };
  const wheel = (e: WheelEvent) => { if (!e.ctrlKey || !e.deltaY) return; e.preventDefault(); d().by('zoom', e.deltaY < 0 ? 1 : -1); };
  addEventListener('keydown', key); addEventListener('wheel', wheel, { passive: false });
  return () => { removeEventListener('keydown', key); removeEventListener('wheel', wheel); };
}
