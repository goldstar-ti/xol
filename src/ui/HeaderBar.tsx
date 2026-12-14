import { useEffect, useState } from 'react';
import { useCanvas } from '../lib/canvas';
import { useDisplay } from '../lib/display';
import { DEVICES } from '../lib/geom';
import { hooks } from '../lib/shortcuts';
import { useStore } from '../lib/store';
import type { Doc } from '../lib/types';
import { useView } from '../lib/view';
import { CommandBar } from './CommandBar';
import { HelpGroup } from './help/HelpGroup';
import { Icon } from './Icon';
import { NameDialog } from './NameDialog';
import { REGISTRY } from './registry';
import { Shortcuts } from './Shortcuts';

export const MODES = { light: 'Light', 'colourful-light': 'Colourful light', dark: 'Dark', 'colourful-dark': 'Colourful dark' };
type Props = { onOpen(): void; onSave(as: Doc['kind']): void; onSaveSession(): void; onRename(name: string): void; mode: string; setMode(m: string): void };
const Sep = () => <span className="xo-sep" aria-hidden="true" />;

export function HeaderBar({ onOpen, onSave, onSaveSession, onRename, mode, setMode }: Props) {
  const s = useStore(), [naming, setNaming] = useState(false), [sheet, setSheet] = useState(false), { zoom, text, by, reset } = useDisplay(), { side, set } = useView(), { hidden, show } = useCanvas();
  const other = side === 'portrait' ? 'landscape' : 'portrait', away = REGISTRY.filter(e => s.doc && e.when(s.doc) && hidden.includes(e.id));
  const tool = (label: string, id: string, run: () => void, disabled = false, pressed?: boolean) => {
    const [, name, keys] = /^(.*?)(?: \((.+)\))?$/.exec(label)!;   // a trailing (k) is the shortcut, read out apart from the name
    return <button className="wb-icon" aria-label={name} data-keys={keys} aria-pressed={pressed} disabled={disabled} onClick={run}><Icon id={`${id}-icon`} /></button>;
  };
  useEffect(() => { hooks.sheet = () => setSheet(true); }, []);
  const save = (label: string, ok: boolean | undefined, run: () => void, primary = false) =>
    <button className={primary ? 'wb-btn wb-btn-primary' : 'wb-btn'} disabled={!ok} onClick={run}>{label}</button>;
  return <header className="xo-top">
    <div className="xo-bar">
      <strong className="xo-brand">WM<span>KS</span></strong>
      {tool('Open a file or a saved session', 'open-file', onOpen)}
      {tool('Undo', 'undo', s.undo, !s.past.length)}
      {tool('Redo', 'redo', s.redo, !s.future.length)}
      <Sep />
      {save('Save backup', s.doc?.kind === 'config', () => onSave('config'), true)}
      {save('Save layout', !!s.doc?.layouts.length, () => onSave('layouts'))}
      {save('Save theme', !!s.doc?.themes.length, () => onSave('theme'))}
      {save('Save session', !!s.doc, onSaveSession)}
      {s.file && <><Sep /><button className="xo-file" data-tip="Rename file" onClick={() => setNaming(true)}>{s.file}</button></>}
    </div>
    <CommandBar />
    {!!away.length && <div className="xo-bar xo-shelf" role="group" aria-label="Hidden widgets">
      <span className="xo-cap">Hidden widgets</span>
      {away.map(e => <button key={e.id} className="wb-btn" onClick={() => show(e.id)}><Icon id="eye-icon" />{e.title}</button>)}
    </div>}
    <div className="xo-bar">
      {tool('Reset arrangement: fit every card (r)', 'arrange', () => hooks.tidy(), !s.doc)}
      <Sep />
      {tool('Zoom out (,)', 'zoom-out', () => by('zoom', -1))}
      <button className="wb-btn" data-tip="Zoom to 100%" data-keys="m" aria-label={`Zoom ${Math.round(zoom * 100)}%. Select to reset to 100%.`} onClick={() => reset('zoom')}>{Math.round(zoom * 100)}%</button>
      {tool('Zoom in (.)', 'zoom-in', () => by('zoom', 1))}
      <Sep />
      {tool('Smaller text (<)', 'text-smaller', () => by('text', -1))}
      <button className="wb-btn" data-tip="Text to 100%" data-keys="M" aria-label={`Text ${Math.round(text * 100)}%. Select to reset to 100%.`} onClick={() => reset('text')}>{Math.round(text * 100)}%</button>
      {tool('Larger text (>)', 'text-larger', () => by('text', 1))}
      {tool('Keyboard shortcuts (?)', 'shortcuts', () => setSheet(true))}
      <Sep />
      <span className="xo-note">{DEVICES[side].W} dp wide</span>
      {tool(`Show ${other}`, 'rotate', () => set({ side: other }))}
      <Sep />
      {Object.entries(MODES).map(([k, v]) => tool(`${v} (t)`, `mode-${k}`, () => setMode(k), false, k === mode))}
      <Sep />
      <HelpGroup tool={tool} hasDoc={!!s.doc} />
    </div>
    <Shortcuts open={sheet} onClose={() => setSheet(false)} />
    <NameDialog key={s.file} file={s.file} open={naming} onSave={onRename} onClose={() => setNaming(false)} />
  </header>;
}
