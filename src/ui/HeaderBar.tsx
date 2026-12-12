import { useState } from 'react';
import { useCanvas } from '../lib/canvas';
import { DEVICES } from '../lib/geom';
import { useStore } from '../lib/store';
import type { Doc } from '../lib/types';
import { useView } from '../lib/view';
import { CommandBar } from './CommandBar';
import { Icon } from './Icon';
import { NameDialog } from './NameDialog';
import { REGISTRY } from './registry';

const MODES = { light: 'Light', 'colourful-light': 'Colourful light', dark: 'Dark', 'colourful-dark': 'Colourful dark' };
type Props = { onOpen(): void; onSave(as: Doc['kind']): void; onSaveSession(): void; onRename(name: string): void; mode: string; setMode(m: string): void };
const Sep = () => <span className="xo-sep" aria-hidden="true" />;

export function HeaderBar({ onOpen, onSave, onSaveSession, onRename, mode, setMode }: Props) {
  const s = useStore(), [naming, setNaming] = useState(false), { side, set } = useView(), { hidden, show } = useCanvas();
  const other = side === 'portrait' ? 'landscape' : 'portrait', away = REGISTRY.filter(e => s.doc && e.when(s.doc) && hidden.includes(e.id));
  const tool = (label: string, id: string, run: () => void, disabled = false, pressed?: boolean) =>
    <button className="wb-icon" title={label} aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={run}><Icon id={`${id}-icon`} /></button>;
  const save = (text: string, ok: boolean | undefined, run: () => void, primary = false) =>
    <button className={primary ? 'wb-btn wb-btn-primary' : 'wb-btn'} disabled={!ok} onClick={run}>{text}</button>;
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
      {s.file && <><Sep /><button className="xo-file" title="Rename file" onClick={() => setNaming(true)}>{s.file}</button></>}
    </div>
    <CommandBar />
    {!!away.length && <div className="xo-bar xo-shelf" role="group" aria-label="Hidden widgets">
      <span className="xo-cap">Hidden widgets</span>
      {away.map(e => <button key={e.id} className="wb-btn" onClick={() => show(e.id)}><Icon id="eye-icon" />{e.title}</button>)}
    </div>}
    <div className="xo-bar">
      <span className="xo-note">{DEVICES[side].W} dp wide</span>
      {tool(`Show ${other}`, 'rotate', () => set({ side: other }))}
      <Sep />
      {Object.entries(MODES).map(([k, v]) => tool(v, `mode-${k}`, () => setMode(k), false, k === mode))}
      <Sep />
      <a className="wb-icon" href="https://wmkeyboard.pages.dev/" target="_blank" rel="noreferrer" title="Help" aria-label="Help"><Icon id="documentation-icon" /></a>
    </div>
    <NameDialog key={s.file} file={s.file} open={naming} onSave={onRename} onClose={() => setNaming(false)} />
  </header>;
}
