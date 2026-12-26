import { useEffect, useState } from 'react';
import { Btn, Icon, Seg, Slider, useDrag } from './bits';
import { alpha, argb, css, hex } from './core/colour';
import { allThemes } from './core/doc';
import { boardSkin, skin } from './core/shapes';
import { useStore } from './core/store';
import { AllOf } from './home';
import type { Key, Theme } from './core/types';
import { BLANK_KEY } from './data/key.fields';
import { bridge } from './bridge';
import { Pic } from './settings';
import { editTheme, show, st, themeNow, useTheme as turnOn, useUi } from './state';

type F = [field: string, name: string, ...fallback: string[]];
export const PARTS: { id: string; name: string; f: F[] }[] = [
  { id: 'key', name: 'Letter keys', f: [['keyBackground', 'Key'], ['keyText', 'Letter']] },
  { id: 'mod', name: 'Special keys', f: [['modifierKeyBackground', 'Key'], ['modifierKeyText', 'Symbol', 'keyText']] },
  { id: 'enter', name: 'Enter', f: [['enterKeyBackground', 'Key'], ['enterKeyText', 'Symbol']] },
  { id: 'board', name: 'Background', f: [['boardBackground', 'Colour']] },
  { id: 'hint', name: 'Corner hints', f: [['hintText', 'Hint', 'keyText']] },
  { id: 'bar', name: 'Toolbar', f: [['toolbarBackground', 'Strip', 'boardBackground'], ['toolCircleBackground', 'Circle'], ['toolbarIcon', 'Icon', 'keyText']] },
  { id: 'press', name: 'While pressed', f: [['pressedKeyBackground', 'Key', 'modifierKeyBackground'], ['pressedKeyText', 'Letter', 'keyText']] },
  { id: 'edge', name: 'Key edges', f: [['keyBorderColor', 'Edge', 'keyText']] },
];
const val = (t: Theme, f: F): number => { for (const k of [f[0], ...f.slice(2)]) if (typeof t[k] === 'number') return t[k]; return 0xff888888; };

const rgb = (c: number) => [(c >>> 16) & 255, (c >>> 8) & 255, c & 255];
function hsv(c: number): [number, number, number] { const [r, g, b] = rgb(c).map(x => x / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b); return [d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0, M ? d / M : 0, M]; }
function unhsv(h: number, s: number, v: number, a: number) { const f = (n: number) => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return ((a << 24) | (f(5) << 16) | (f(3) << 8) | f(1)) >>> 0; }
const lum = (c: number[]) => c.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const mix = (top: number, under: number[]) => { const a = alpha(top) / 255; return rgb(top).map((v, i) => v * a + under[i] * (1 - a)); };
export function contrast(label: number, face: number, board: number) { const u = mix(face, rgb(board)), [hi, lo] = [lum(mix(label, u)), lum(u)].sort((a, b) => b - a); return (hi + 0.05) / (lo + 0.05); }

const SWATCHES = ['#ffffff', '#f3f6f7', '#dfe3ec', '#9fabb4', '#42525c', '#0e1a1f', '#7fffd4', '#08775f', '#b6f23a', '#4f7a00', '#ffd166', '#ef5b3f', '#c0271f', '#7a5cff', '#2f6fde', '#9fd3ff'];
export function Picker({ value, onChange, plain }: { value: number; onChange(c: number): void; plain?: boolean }) {
  const [h, sat, v] = hsv(value), a = alpha(value) || 255, [hue, setHue] = useState(h), [txt, setTxt] = useState(hex(value));
  useEffect(() => { if (sat > 0.02 && v > 0.02) setHue(h); setTxt(hex(value)); }, [value]);   // grey has no hue of its own, so the last one is kept
  const s = st(), sv = useDrag((x, y) => onChange(unhsv(hue, x, 1 - y, a)), s.beginDrag, s.endDrag), hu = useDrag(x => { const n = Math.min(359, x * 360); setHue(n); onChange(unhsv(n, sat, v, a)); }, s.beginDrag, s.endDrag);
  return <>
    <div className="sv" {...sv} style={{ background: `linear-gradient(#0000,#000),linear-gradient(90deg,#fff,hsl(${hue} 100% 50%))` }}><u style={{ left: `clamp(17px, ${sat * 100}%, calc(100% - 17px))`, top: `clamp(17px, ${(1 - v) * 100}%, calc(100% - 17px))`, background: hex(value) }} /></div>
    <div className="hue" {...hu}><u style={{ left: `clamp(16px, ${(hue / 360) * 100}%, calc(100% - 16px))`, background: `hsl(${hue} 100% 50%)` }} /></div>
    <div className="sw">{SWATCHES.map(c => <button key={c} aria-label={`Colour ${c}`} aria-pressed={hex(value) === c} style={{ background: c }} onClick={() => onChange(argb(c, a))} />)}</div>
    <div className="row"><label className="field side">Code<input id="hex" value={txt} onChange={e => { setTxt(e.target.value); if (/^#?[0-9a-f]{6}$/i.test(e.target.value)) onChange(argb('#' + e.target.value.replace('#', '').toLowerCase(), a)); }} autoCapitalize="off" autoComplete="off" spellCheck={false} /></label>
      {!plain && <><span className="hint">Solid {Math.round((a / 255) * 100)}%</span><Btn small icon="minus" aria-label="More see-through" onClick={() => onChange(((Math.max(13, a - 26) << 24) | (value & 0xffffff)) >>> 0)} /><Btn small icon="plus" aria-label="More solid" onClick={() => onChange(((Math.min(255, a + 26) << 24) | (value & 0xffffff)) >>> 0)} /></>}</div></>;
}
const mini = ['qwe', '⇧a⏎'].map(r => [...r].map(c => ({ ...BLANK_KEY, label: c, action: { type: c === '⇧' ? 'shift' : c === '⏎' ? 'enter' : 'text' } }) as Key));
export const SHAPES = [['ROUNDED', 'Rounded'], ['SHARP', 'Square'], ['PILL', 'Pill'], ['SQUIRCLE', 'Squircle'], ['CIRCLE', 'Circle'], ['CUT', 'Cut'], ['HEXAGON', 'Hexagon'], ['OVAL', 'Oval']] as const;

export function ThemePanel() {
  const s = useStore(), u = useUi(), d = s.doc!, t = themeNow(d, s.themeId), [page, setPage] = useState<'pick' | 'colour' | 'shape'>('colour'), [which, setWhich] = useState(0);
  const part = PARTS.find(p => p.id === u.part) ?? PARTS[0], f = part.f[which] ?? part.f[0], v = val(t, f), used = d.settings.keyboard_theme_id?.value;
  useEffect(() => setWhich(0), [part.id]);
  useEffect(() => { u.set({ colouring: page === 'colour' }); return () => u.set({ colouring: false }); }, [page]);
  const face = part.f.length > 1 && part.id !== 'bar' ? contrast(val(t, part.f[1]), val(t, part.f[0]), t.boardBackground) : part.id === 'hint' ? contrast(v, t.keyBackground, t.boardBackground) : 0;
  return <div className="panel">
    <Seg label="Theme" value={page} onPick={setPage} items={[['pick', 'Themes'], ['colour', 'Colours'], ['shape', 'Shape']]} />
    {page === 'pick' && <><button className="line go" onClick={() => { bridge.buzz(); show('make'); }}><Pic id="looks" /><span><b>Make a theme</b><small>From a colour or two, or a picture</small></span><Icon id="right" s={20} /></button>
      {!!d.extra.settingsKnown && !d.extra.themesKnown && <p className="note">This read has no themes of yours in it. To edit them, open a full backup: tap Get at the top.</p>}
      <div className="themes">{allThemes(d).map(x => <button key={x.id} className="theme" aria-pressed={x.id === t.id} onClick={() => { s.set({ themeId: x.id }); if (x.id !== used) turnOn(x.id); }}>
        <span style={{ ...boardSkin(x) }}>{mini.map((r, i) => <span key={i}>{r.map(k => <i key={k.label} style={{ ...skin(k, x, false) }}>{k.label === '⇧' || k.label === '⏎' ? '' : k.label}</i>)}</span>)}</span>{x.name}</button>)}</div></>}
    {page === 'colour' && <>
      <div className="parts">{PARTS.map(p => <button key={p.id} aria-pressed={p.id === part.id} onClick={() => u.set({ part: p.id })}><i style={{ background: css(val(t, p.f[0])) }} />{p.name}</button>)}</div>
      {part.f.length > 1 && <Seg label={part.name} value={String(which)} onPick={x => setWhich(+x)} items={part.f.map((x, i) => [String(i), x[1]] as const)} />}
      <Picker value={v} onChange={c => editTheme(x => { x[f[0]] = c; if (part.id === 'edge' && !x.keyBorderWidthDp) x.keyBorderWidthDp = 1.5; })} />
      {!!face && <p className={face < 3 ? 'warn' : 'note'}><Icon id={face < 3 ? 'warn' : 'check'} />{face >= 7 ? 'Very easy to read' : face >= 4.5 ? 'Easy to read' : face >= 3 ? 'Readable, but faint' : 'Hard to read'}: {face.toFixed(1)} to 1</p>}</>}
    {page === 'shape' && <>
      <div className="chips four">{SHAPES.map(([id, n]) => <button key={id} className="chip" aria-pressed={t.keyShape === id} onClick={() => { bridge.buzz(); editTheme(x => { x.keyShape = id; }); }}><i className="shape" style={{ ...skin({ ...BLANK_KEY, label: 'a' }, { ...t, keyShape: id }, false) }}>a</i>{n}</button>)}</div>
      <Slider name="Rounded corners" min={0} max={28} step={1} unit="dp" value={t.keyCornerRadiusDp ?? 8} onChange={x => editTheme(y => { y.keyCornerRadiusDp = x; })} begin={s.beginDrag} end={s.endDrag} />
      <Slider name="Edge thickness" min={0} max={4} step={0.5} unit="dp" value={t.keyBorderWidthDp ?? 0} onChange={x => editTheme(y => { y.keyBorderWidthDp = x; if (y.keyBorderColor == null) y.keyBorderColor = y.keyText; })} begin={s.beginDrag} end={s.endDrag} /></>}
    <AllOf part="looks" name="Every colour and theme option" />
  </div>;
}
