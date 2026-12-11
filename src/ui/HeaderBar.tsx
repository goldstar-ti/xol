import { useState } from 'react';
import { useStore } from '../lib/store';
import type { Doc } from '../lib/types';
import { NameDialog } from './NameDialog';

const MODES = { light: 'Light', 'colourful-light': 'Colourful light', dark: 'Dark', 'colourful-dark': 'Colourful dark' };
type Props = { onOpen(): void; onSave(as: Doc['kind']): void; onSaveSession(): void; onRename(name: string): void; mode: string; setMode(m: string): void };
const icon = (id: string) => <svg width="20" height="20" aria-hidden="true"><use href={`${import.meta.env.BASE_URL}icons.svg#${id}`} /></svg>;
const Sep = () => <span className="xo-sep" aria-hidden="true" />;

export function HeaderBar({ onOpen, onSave, onSaveSession, onRename, mode, setMode }: Props) {
  const s = useStore(), [naming, setNaming] = useState(false);
  const tool = (label: string, id: string, run: () => void, disabled = false) =>
    <button className="ng-icon-btn" title={label} aria-label={label} disabled={disabled} onClick={run}>{icon(id)}</button>;
  return <header className="ng-toolbar">
    {tool('Open file', 'open-file-icon', onOpen)}
    {tool('Open session', 'open-session-icon', onOpen)}
    <Sep />
    {tool('Undo', 'undo-icon', s.undo, !s.past.length)}
    {tool('Redo', 'redo-icon', s.redo, !s.future.length)}
    <Sep />
    <button className="ng-btn ng-btn-primary" disabled={s.doc?.kind !== 'config'} onClick={() => onSave('config')}>Save backup</button>
    <button className="ng-btn" disabled={!s.doc?.layouts.length} onClick={() => onSave('layouts')}>Save layout</button>
    <button className="ng-btn" disabled={!s.doc?.themes.length} onClick={() => onSave('theme')}>Save theme</button>
    <button className="ng-btn" disabled={!s.doc} onClick={onSaveSession}>Save session</button>
    {s.file && <button className="ng-btn ng-btn-quiet xo-file" title="Rename file" onClick={() => setNaming(true)}>{s.file}</button>}
    <div className="ng-seg" role="group" aria-label="Colour mode" style={s.file ? undefined : { marginLeft: 'auto' }}>
      {Object.entries(MODES).map(([k, v]) => <button key={k} className="ng-seg-btn" title={v} aria-label={v} aria-pressed={k === mode} onClick={() => setMode(k)}>{icon(`mode-${k}-icon`)}</button>)}
    </div>
    <NameDialog key={s.file} file={s.file} open={naming} onSave={onRename} onClose={() => setNaming(false)} />
  </header>;
}
