// What a help entry adds beside its text: the value guide against the person's own value, the version mark, the phone path and QR code, related entries, and "This did not help".
import { useEffect, useState } from 'react';
import { fieldOf, rangeText, useReview, valueLines } from '../../lib/help';
import { currentLine, openLink, sinceMark } from '../../lib/helpextra';
import { findEntry, mapEntry } from '../../lib/helpfallback';
import { saveNote } from '../../lib/helpreview';
import type { Entry } from '../../lib/helptypes';
import { range, type Read } from '../../lib/preview';
import { useStore } from '../../lib/store';
import { Scale } from '../Scale';
import { HelpQr } from './HelpQr';
import { NoteEdit } from './ReviewEdit';

export function Values({ e, value }: { e: Entry; value?: Read }) {
  const lines = valueLines(e), now = currentLine(e, value?.value), r = range(fieldOf(e.id)) as { unit?: string; min: number | null; max: number | null; def: number | null } | undefined;
  if (!lines.length) return null;
  const own = value?.from === 'yours', shown = value?.value == null ? undefined : `${value.value}${r?.unit ? ` ${r.unit}` : ''}`;
  return <section className="xo-help-sec"><h4>What each value does</h4>
    <dl className="xo-help-values">{lines.map(l => <div key={l.label}><dt>{l.label}</dt>
      <dd>{l.text}{l.label === 'Range' && <Scale r={r} value={value?.value} own={own} />}{l.label === now && <span className="wb-tag xo-help-from" data-own={own || undefined}>{own ? 'Yours' : 'Default'}</span>}</dd></div>)}
    </dl>{rangeText(e.id) && shown && <p>{own ? 'Yours' : 'Default'}: {shown}</p>}</section>;
}

export function SinceMark({ since }: { since: string | null }) {
  const backup = useStore(s => s.doc?.env.appVersionName), m = sinceMark(since, typeof backup === 'string' ? backup : undefined);
  if (!m) return null;
  return m.older
    ? <div className="wb-alert"><span className="wb-alert-title">{m.text}</span><span>Update WM Keyboard on the phone to use this setting.</span></div>
    : <p className="xo-help-since">{m.text}</p>;
}

export const Where = ({ e }: { e: Entry }) => e.path.length > 0 || e.route
  ? <div className="xo-help-where"><span>On the phone: {e.path.join(' › ')}</span>{e.route && <code>{e.route}</code>}</div> : null;

export function Qr({ e }: { e: Entry }) {
  const [link, setLink] = useState<string>(), [busy, setBusy] = useState(false);
  if (!e.id.startsWith('setting:') || !e.route) return null;
  const show = async () => {
    setBusy(true);
    const m = await mapEntry(fieldOf(e.id)).catch(() => undefined);
    setLink(openLink(e.route!, m?.res, e.since ?? m?.since)); setBusy(false);
  };
  return link ? <HelpQr link={link} /> : <button className="wb-btn" disabled={busy} onClick={() => void show()}>Show a QR code to open this on the phone</button>;
}

const useTitle = (id: string) => {
  const [got, set] = useState<{ id: string; title: string }>();
  useEffect(() => { let live = true; findEntry(id).then(f => live && set({ id, title: f.entry.title }), () => undefined); return () => { live = false; }; }, [id]);
  return got?.id === id && got.title ? got.title : id;
};
const Link = ({ id, onOpen }: { id: string; onOpen?(id: string): void }) => { const title = useTitle(id); return <button className="wb-tag xo-help-tag" aria-label={`Open help for ${title}`} onClick={() => onOpen?.(id)}>{title}</button>; };

export const Related = ({ e, onOpen }: { e: Entry; onOpen?(id: string): void }) => e.depends.length || e.affects.length
  ? <div className="xo-help-links">
    {e.depends.length > 0 && <span>Depends on</span>}{e.depends.map(id => <Link key={id} id={id} onOpen={onOpen} />)}
    {e.affects.length > 0 && <span>Affects</span>}{e.affects.map(id => <Link key={id} id={id} onOpen={onOpen} />)}
  </div> : null;

export function DidNotHelp({ e, area }: { e: Entry; area: string }) {
  const { set } = useReview(), [mode, setMode] = useState<'idle' | 'edit' | 'done'>('idle');
  if (mode === 'done') return <p className="xo-help-noted">Noted. Export the notes from the Help review card.</p>;
  if (mode === 'edit') return <NoteEdit start="" onCancel={() => setMode('idle')} onSave={t => { if (t) set(s => saveNote(s, e, area, t)); setMode(t ? 'done' : 'idle'); }} />;
  return <button className="wb-btn" onClick={() => setMode('edit')}>This did not help</button>;
}
