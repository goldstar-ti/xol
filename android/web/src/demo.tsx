// The player for the action demos: a small phone with a text box, a strip and a keyboard, moved from frame to frame.
// The key being shown is lime. Tap the picture to pause. With animations turned off on the phone it waits for Next instead.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { bridge } from './bridge';
import { Btn, Icon } from './bits';

type Item = string;
export type Pan = { t: string; g?: Item[]; cols?: number; s?: number; l?: Item[]; b?: ReactNode; cap?: string; rot?: number; dx?: number; dy?: number; cam?: ReactNode; scan?: boolean; n?: ReactNode };
export type Over = { full?: boolean; t?: string; l?: Item[]; g?: Item[]; b?: ReactNode; cap?: string; from?: 'top' | 'bottom' | 'side' | 'rise'; dark?: boolean };
/** One frame. What stays until changed: x, on, kb, pan, strip, note, form, over, btn, bub, pic, face, col. What lasts one frame: press, hold, k, pick, chip, at, ms. */
export type F = {
  x?: string;                       // the text box: | is the cursor, [ ] is selected, { } is about to go
  on?: boolean; kb?: string; pan?: Pan | null; strip?: string[] | null; note?: string | null; form?: '' | 'one' | 'split' | 'float' | 'hide' | 'tall'; over?: Over | null;
  btn?: string; bub?: string | null; pic?: ReactNode; face?: string; col?: number | null;
  press?: boolean; hold?: boolean; k?: string; pick?: number; chip?: number; at?: [number, number]; ms?: number;
};
const W = 480, H = 330, Y = 164;
const row = (s: string) => s.split(' ');
const KB: Record<string, { rows: string[][]; tail: string[] }> = {
  abc: { rows: [row('q w e r t y u'), row('a s d f g h j')], tail: [' ', '.'] }, ABC: { rows: [row('Q W E R T Y U'), row('A S D F G H J')], tail: [' ', '.'] },
  sym1: { rows: [row('1 2 3 4 5 6 7'), row('@ # $ _ & - +')], tail: [' ', '.'] }, sym2: { rows: [row('~ • √ π ÷ × ¶'), row('£ € ¥ ^ ° = %')], tail: [' ', '.'] },
  fn: { rows: [row('F1 F2 F3 F4 F5 F6 F7'), row('Esc Home End PgUp PgDn Del Ins')], tail: [' ', '.'] }, fr: { rows: [row('a z e r t y u'), row('q s d f g h j')], tail: ['Français', '.'] },
  mine: { rows: [row('★ ✓ → ← ½ ² °'), row('€ £ • « » … –')], tail: [' ', '.'] }, other: { rows: [row('q w e r t y u'), row('a s d f g h j')], tail: ['Other keyboard', '.'] }, dark: { rows: [row('q w e r t y u'), row('a s d f g h j')], tail: [' ', '.'] },
  nav: { rows: [row('← → ↑ ↓'), row('Copy Cut Paste')], tail: [' ', '.'] }, dots: { rows: [row('2 3 4'), row('5 6')], tail: [' ', '.'] }, morse: { rows: [row('q w e r t y u'), row('a s d f g h j')], tail: ['–', ' '] },
  morse2: { rows: [row('q w e r t y u'), row('a s d f g h j')], tail: ['·', ' '] }, fancy: { rows: [row('𝓺 𝔀 𝓮 𝓻 𝓽 𝔂 𝓾'), row('𝓪 𝓼 𝓭 𝓯 𝓰 𝓱 𝓳')], tail: [' ', '.'] },
};
type Box = { x: number; y: number; w: number; h: number };
const place = (b: Box, form: F['form']): Box => {
  const s = (k: number, x0: number, y0: number, ky = k) => ({ x: x0 + b.x * k, y: y0 + b.y * ky, w: b.w * k, h: b.h * ky });
  if (form === 'one') return s(0.7, 144, 0, 1); if (form === 'float') return s(0.66, 100, 74, 0.66); if (form === 'tall') return s(1, 0, -110, 1.333); if (form === 'hide') return { ...b, y: b.y + 200 };
  if (form === 'split') { const right = b.x + b.w / 2 > W / 2; return { ...b, x: b.x * 0.78 + (right ? W * 0.22 : 0), w: b.w * 0.78 }; }
  return b;
};
function board(kb: string) {
  const { rows, tail } = KB[kb] ?? KB.abc, gap = 6, out: (Box & { c: string })[] = [];
  rows.forEach((r, i) => { const w = (W - gap * (r.length + 1)) / r.length; r.forEach((c, j) => out.push({ c, x: gap + j * (w + gap), y: Y + i * 55, w, h: 49 })); });
  out.push({ c: tail[0], x: 168, y: Y + 110, w: 214, h: 49 }, { c: tail[1], x: 388, y: Y + 110, w: 86, h: 49 });
  return out;
}
const KEY: Box = { x: 6, y: Y + 110, w: 156, h: 49 }, P0 = 124;
const mid = (b: Box): [number, number] => [b.x + b.w / 2, b.y + b.h / 2];
const cell = (p: Pan, i: number): Box => { if (p.l) { const h = Math.min(56, 164 / p.l.length); return { x: 10, y: P0 + 37 + i * h, w: W - 20, h: h - 5 }; } const n = p.g!.length, c = p.cols ?? 5, r = Math.ceil(n / c), w = (W - 20) / c, h = 160 / r; return { x: 10 + (i % c) * w, y: P0 + 40 + Math.floor(i / c) * h, w, h }; };

// Puts the cursor where the text says, as its own piece, so it can be seen sliding.
function Field({ x, tall, big }: { x: string; tall: boolean; big: boolean }) {
  const spot = useRef<HTMLSpanElement>(null), [c, setC] = useState<[number, number]>([10, 10]), parts: ReactNode[] = []; let cls = '', buf = '', n = 0;
  const flush = () => { if (buf) parts.push(<span key={n++} className={cls}>{buf}</span>); buf = ''; };
  for (const ch of x) { if (ch === '|') { flush(); parts.push(<span key={n++} ref={spot} className="d-spot">{'\u200b'}</span>); } else if (ch === '[' || ch === '{') { flush(); cls = ch === '[' ? 'd-sel' : 'd-del'; } else if (ch === ']' || ch === '}') { flush(); cls = ''; } else buf += ch; }
  flush();
  useLayoutEffect(() => { const e = spot.current; if (e) setC([e.offsetLeft, e.offsetTop]); }, [x, big]);
  const has = x.includes('|');
  return <div className={`d-field${big ? ' d-large' : ''}`} style={{ height: tall ? 316 : 112 }}>{parts}{has && <i className="d-caret" style={{ transform: `translate(${c[0]}px,${c[1]}px)` }} />}</div>;
}
const Panel = ({ p, pick }: { p: Pan; pick?: number }) => <div className="d-pan"><b>{p.t}</b>
  {(p.g ?? p.l)?.map((it, i) => { const b = cell(p, i); return <span key={i} className={p.l ? 'd-li' : 'd-gi'} aria-pressed={i === pick} style={{ left: b.x, top: b.y - P0, width: b.w, height: b.h, fontSize: p.l ? 25 : p.s ?? 36 }}>{it}</span>; })}
  {p.cam !== undefined && <div className="d-cam">{p.cam}{p.scan && <i />}</div>}
  {(p.b || p.cap) && <div className="d-big"><span style={{ transform: `translate(${p.dx ?? 0}px,${p.dy ?? 0}px) rotate(${p.rot ?? 0}deg)` }}>{p.b}</span>{p.cap && <em>{p.cap}</em>}</div>}{p.n}</div>;
const Cover = ({ o }: { o: Over }) => <div className={`d-over ${o.full ? 'full' : ''} ${o.from ?? ''} ${o.dark ? 'dark' : ''}`}>{o.t && <b>{o.t}</b>}{o.l?.map((t, i) => <span key={i}>{t}</span>)}{o.g && <div>{o.g.map((t, i) => <i key={i}>{t}</i>)}</div>}{o.b && <strong>{o.b}</strong>}{o.cap && <em>{o.cap}</em>}</div>;

const STICKY = ['x', 'on', 'kb', 'pan', 'strip', 'note', 'form', 'over', 'btn', 'bub', 'pic', 'face', 'col'] as const;
/** Every frame with what it keeps from the ones before. */
export const roll = (fs: F[]): F[] => { let keep: F = {}; return fs.map(f => { const all = { ...keep, ...f }; keep = Object.fromEntries(STICKY.filter(k => all[k] !== undefined).map(k => [k, all[k]])); return all; }); };
export const still = () => bridge.info().still || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Stage({ f, face, big }: { f: F; face: ReactNode; big: boolean }) {
  const cells = board(f.kb ?? 'abc'), down = f.press || f.hold, hid = f.form === 'hide', key = place(KEY, f.form), bg = place({ x: 0, y: Y - 6, w: W, h: H - Y + 6 }, f.form === 'split' ? '' : f.form);
  const hit = f.k !== undefined ? cells.find(c => c.c === f.k) : undefined;
  const finger = f.at ?? (f.pick !== undefined && f.pan ? mid(cell(f.pan, f.pick)) : f.chip !== undefined ? [7 + (f.chip + 0.5) * (466 / (f.strip?.length ?? 3)), 140] as [number, number] : hit ? mid(place(hit, f.form)) : down ? (f.col != null ? [60, Y + 82] as [number, number] : mid(key)) : null);
  const cellCss = (b: Box) => ({ transform: `translate(${b.x}px,${b.y}px)`, width: b.w, height: b.h });
  return <div className={`d-stage kb-${f.kb ?? 'abc'}`}>
    <Field x={f.x ?? ''} tall={hid} big={big} />{f.btn && <span className={`d-btn${f.bub && !f.x?.replace('|', '') ? ' hot' : ''}`}>{f.btn}</span>}{f.bub && <span className="d-bub" key={f.bub}>{f.bub}</span>}{f.pic && <span className="d-pic" style={typeof f.pic === 'string' && f.pic.length > 3 ? { fontSize: 40 } : undefined}>{f.pic}</span>}
    {f.over && !f.over.full && <Cover o={f.over} />}
    {f.strip && !hid && <div className="d-strip">{f.strip.map((s, i) => <span key={i} aria-pressed={i === f.chip}>{s}</span>)}</div>}
    <div className="d-bg" style={cellCss(bg)} />
    {cells.map((c, i) => <span key={i} className={`d-key${hit === c ? ' hit' : ''}`} style={{ ...cellCss(place(c, f.form)), fontSize: [...c.c].length > 3 ? 17 : 24 }}>{c.c}</span>)}
    {f.col != null ? <div className="d-col"><div style={{ transform: `translateY(${-f.col * 54}px)` }}>{['+', '−', '×', '÷', '=', '%'].map(c => <span key={c}>{c}</span>)}</div></div>
      : <span className={`d-key d-me${down ? ' down' : ''}${f.on ? ' lit' : ''}`} style={{ ...cellCss(key), opacity: hid ? 0 : 1 }}>{f.face ?? face}</span>}
    {f.note && <div className="d-note" key={f.note}><span>{f.note}</span></div>}
    {f.pan && <Panel key={f.pan.t} p={f.pan} pick={f.pick} />}
    {f.over?.full && <Cover key={f.over.t ?? 'o'} o={f.over} />}
    <i className={`d-finger${finger ? ' in' : ''}${down || hit || f.pick !== undefined || f.chip !== undefined ? ' tap' : ''}`} style={finger ? { left: finger[0], top: finger[1] } : undefined} />
    {f.hold && <i className="d-hold">Hold</i>}
  </div>;
}

export function Demo({ id, frames, face, name, say }: { id: string; frames: F[]; face: ReactNode; name: string; say: string }) {
  const fs = roll(frames), big = fs.every(x => { const l = (x.x ?? '').replace(/[|[\]{}]/g, '').split('\n'); return l.length < 3 && l.every(y => y.length < 21); }), box = useRef<HTMLDivElement>(null), [z, setZ] = useState(1), [i, setI] = useState(0), [calm] = useState(still), [go, setGo] = useState(!calm), [was, setWas] = useState(id);
  if (was !== id) { setWas(id); setI(0); setGo(!calm); }
  const at = Math.min(i, fs.length - 1), f = fs[at], last = at === fs.length - 1;
  useLayoutEffect(() => { const o = new ResizeObserver(() => { if (box.current) setZ(box.current.clientWidth / W); }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (!go) return; const t = setTimeout(() => setI(last ? 0 : at + 1), f.ms ?? (last ? 1900 : f.press ? 480 : f.hold ? 1100 : at ? 1050 : 1200)); return () => clearTimeout(t); }, [go, at, last, id]);
  return <figure className={`demo${calm ? ' calm' : ''}`} data-demo={id} data-frame={at}>
    <div ref={box} className="d-box" style={{ height: H * z }} role="img" aria-label={`${name}: ${say}`} onClick={() => !calm && setGo(!go)}><div style={{ transform: `scale(${z})`, transformOrigin: '0 0', width: W, height: H }}><Stage f={f} face={face} big={big} /></div>
      {!calm && !go && <span className="d-pause"><Icon id="play" s={44} /></span>}</div>
    {calm && <div className="row spread"><b>Step {at + 1} of {fs.length}</b><Btn icon="right" onClick={() => setI(last ? 0 : at + 1)}>{last ? 'Start again' : 'Next'}</Btn></div>}
  </figure>;
}
