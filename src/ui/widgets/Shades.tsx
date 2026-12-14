// Overlays that sit on top of the keyboard, each on its own small preview. Slide the bar to set how strong the overlay is.
import { helpId } from '../../lib/help';
import type { CSSProperties, ReactNode } from 'react';
import { css } from '../../lib/colour';
import { range, usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { look, STATES } from './KeyStates';
import { UNSURE } from './kit';
import { percent, tintAlpha, withAlpha } from './looks';
import { Bar, Num } from './themekit';

const PRIVACY = 'privacy_shade_opacity', PHOTO_SHADE = 'privacy_shade_photo_opacity', TINT = 'incognito_tint', KEYS = 'photo_key_opacity';
export const FIELDS = [PRIVACY, PHOTO_SHADE, TINT, KEYS];
const TINT_FIELD = { k: TINT, t: 'colour' as const, g: '', nullable: true };

// A small board of keys. `over` is drawn on top of it, `keys` styles each key.
function Board({ cls, over, keys, children }: { cls?: string; over?: CSSProperties; keys?: CSSProperties; children?: ReactNode }) {
  const t = usePreview().theme;
  return <div className={`xo-sh-board ${cls ?? ''}`} style={{ background: cls ? undefined : css(t?.boardBackground, 'var(--wb-hud)') }}>
    {[0, 1, 2, 3].map(r => <div key={r} className="xo-sh-row">{Array.from({ length: 9 }, (_, i) => <span key={i} style={{ ...look(t, STATES[0]), ...keys }} />)}</div>)}
    {over && <div className="xo-sh-over" style={over} />}{children}
  </div>;
}

type SlideProps = { f: string; label: string; v: number; on(v: number): void; show: string; hint?: string; min?: number; max?: number };
function Slide({ f, label, v, on, show, hint, min, max }: SlideProps) {
  const rg = range(f);
  return <div className="xo-sh-bar"><Bar label={label} v={v} min={min ?? rg!.min!} max={max ?? rg!.max!} step={rg?.step ?? 0.01} w={150} hint={hint} help={helpId(f)} on={on} />
    <Num label={label} value={Math.round(v * 100)} show={show} hint={hint} help={helpId(f)} on={raw => Number.isFinite(+raw) && on(+raw / 100)} /></div>;
}

export function Shades() {
  const p = usePreview(), shown = (f: string): number => p.get(f).value, tag = (f: string) => { const r = p.get(f); return r.from === 'yours' ? percent(r.value) : `Default, ${percent(r.value)}`; };
  const tint: number | null = p.get(TINT).value ?? null, a = tintAlpha(tint);
  return <div className="xo-tw xo-s-shades">
    <section className="xo-sh-panel"><b>Privacy shade</b>
      <Board over={{ background: 'var(--wb-hud)', opacity: shown(PRIVACY) }} />
      <Slide f={PRIVACY} label="Privacy shade opacity" v={shown(PRIVACY)} show={tag(PRIVACY)} on={v => p.put(PRIVACY, v)} />
      <div className="xo-sh-extra"><span>Over a photo</span><Field compact name="Privacy shade opacity over a photo" {...p.props(PHOTO_SHADE)} /></div></section>
    <section className="xo-sh-panel"><b>Incognito tint</b>
      <Board over={tint == null ? undefined : { background: css(tint) }} />
      <Slide f={TINT} label="Incognito tint opacity" v={a} min={0} max={1} show={tint == null ? 'Off' : percent(a)} hint={UNSURE} on={v => p.put(TINT, withAlpha(tint, v))} />
      <div className="xo-sh-extra"><span>Tint colour</span><Field compact name="Incognito tint colour" f={TINT_FIELD} value={tint} onChange={v => p.put(TINT, v)} /></div></section>
    <section className="xo-sh-panel"><b>Photo keys</b>
      <Board cls="xo-sh-photo" keys={{ opacity: shown(KEYS) }} />
      <Slide f={KEYS} label="Photo keys opacity" v={shown(KEYS)} show={tag(KEYS)} on={v => p.put(KEYS, v)} /></section>
  </div>;
}
