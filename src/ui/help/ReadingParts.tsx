// The editors a reading control opens: a range, a list of choices, a font list with a box for an installed font, and a colour.
import { hexOfCss } from '../../lib/colour';
import { installed } from '../../lib/fonts';
import { FONT_IDS, FONTS, familyOf, LIMITS, THEMES, type FontId, type Reading } from '../../lib/reading';
import { Icon } from '../Icon';
import { label, NAMES, numKey, valueText, type Ctl } from './ReadingControls';

export type Set = (patch: Partial<Reading>) => void;
type E = { c: Ctl; r: Reading; set: Set };

export const RBtn = ({ icon, name, tip, on, grey, open, onClick }: { icon: string; name: string; tip?: string; on?: boolean; grey?: string; open?: boolean; onClick?(): void }) =>
  <button type="button" className={grey ? 'wb-icon xo-greyed' : 'wb-icon'} aria-label={name} data-tip={grey ? `${tip ? `${tip.split(':')[0]}: ` : ''}${grey}` : tip} aria-disabled={grey ? true : undefined} aria-pressed={on} aria-expanded={open}
    onClick={grey ? undefined : onClick}><Icon id={`${icon}-icon`} /></button>;

export const fallback = (r: Reading, c: Ctl) => c.key === 'measure' ? 60 : r.size;
export const stepBy = (r: Reading, c: Ctl, dir: 1 | -1) => { const k = numKey(c); return (r[k] ?? fallback(r, c)) + dir * LIMITS[k].step; };

function Num({ c, r, set }: E) {
  const k = numKey(c), { min, max, step, def } = LIMITS[k];
  return <div className="xo-readrow">
    <input type="range" className="xo-readrange" aria-label={label(c)} min={min} max={max} step={step} value={r[k] ?? fallback(r, c)} onChange={e => set({ [k]: +e.target.value })} />
    <output className="xo-readval">{valueText(r, c)}</output>
    <button type="button" className="wb-btn" onClick={() => set({ [k]: def })}>Reset {c.name}</button>
  </div>;
}

const FACES: [string | null, string][] = [[null, 'Same as text'], ...FONT_IDS.map(f => [f, NAMES[f]] as [string, string]), ['mono', 'Monospace']];
const choices = (c: Ctl): [string | null, string][] => c.key === 'theme' ? THEMES.map(t => [t, NAMES[t]]) : c.key === 'align' ? [['start', NAMES.start], ['justify', NAMES.justify]] : FACES;

function Choice({ c, r, set }: E) {
  return <div className="wb-seg" role="group" aria-label={label(c)}>
    {choices(c).map(([v, text]) => <button key={v ?? 'none'} type="button" aria-pressed={r[c.key] === v} onClick={() => set({ [c.key]: v })}>{text}</button>)}
  </div>;
}

function Font({ r, set }: Omit<E, 'c'>) {
  const bad = r.font === 'own' && !!r.ownFont.trim() && !installed(r.ownFont);
  return <div className="xo-readcol">
    <div className="wb-seg" role="group" aria-label="Font">
      {FONT_IDS.map(f => <button key={f} type="button" aria-pressed={r.font === f} style={f === 'own' ? undefined : { fontFamily: familyOf(f)! }} onClick={() => set({ font: f as FontId })}>{FONTS[f].label}</button>)}
    </div>
    {r.font === 'own' && <>
      <input className="wb-text" aria-label="Installed font name" placeholder="Type a font name" value={r.ownFont} onChange={e => set({ ownFont: e.target.value })} />
      {bad && <p className="xo-readnote">That font is not installed on this computer. Check the name in your system's font list.</p>}
    </>}
  </div>;
}

// The colour the help shows now, read from the reading wrapper: its text, the first background up the tree that is not transparent, and a link.
function startOf(k: 'text' | 'background' | 'link'): string {
  const wrap = document.querySelector('.xo-read');
  if (!wrap) return '#000000';
  if (k === 'text') return hexOfCss(getComputedStyle(wrap).color) ?? '#000000';
  if (k === 'link') {
    const a = wrap.appendChild(document.createElement('a')), c = hexOfCss(getComputedStyle(a).color);
    a.remove();
    return c ?? '#000000';
  }
  for (let el: Element | null = wrap; el; el = el.parentElement) { const c = hexOfCss(getComputedStyle(el).backgroundColor); if (c) return c; }
  return '#000000';
}
function Colour({ c, r, set }: E) {
  const k = c.key as 'text' | 'background' | 'link';
  return <div className="xo-readrow">
    <input type="color" className="xo-readcolour" aria-label={label(c)} value={r[k] ?? startOf(k)} onChange={e => set({ [k]: e.target.value })} />
    <button type="button" className="wb-btn" onClick={() => set({ [k]: null })}>Use the theme's colour</button>
  </div>;
}

export function Editor({ c, r, set }: E) {
  switch (c.kind) {
    case 'num': return <Num c={c} r={r} set={set} />;
    case 'font': return <Font r={r} set={set} />;
    case 'colour': return <Colour c={c} r={r} set={set} />;
    case 'bool': return <button type="button" className="wb-btn" aria-pressed={r[c.key] as boolean} onClick={() => set({ [c.key]: !r[c.key] })}>{label(c)}</button>;
    default: return <Choice c={c} r={r} set={set} />;
  }
}
