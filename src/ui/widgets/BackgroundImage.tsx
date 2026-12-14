// The photo behind the keys. Drag across it for brightness, up and down for opacity; the mouse wheel sets the blur.
import { helpId } from '../../lib/help';
import { useEffect, useRef } from 'react';
import { background, byteSize, clearBackground, setBackground, sizeText, toUrl, type Side } from '../../lib/assets';
import { usePreview } from '../../lib/preview';
import { cur, useStore } from '../../lib/store';
import { look, STATES } from './KeyStates';
import { Readout, Spot, useSlide } from './kit';
import { Bar, Pick } from './themekit';

export const FIELDS = ['theme.backgroundImageBase64', 'theme.backgroundImageLandscapeBase64', 'theme.backgroundImageOpacity', 'theme.backgroundImageBrightness', 'theme.backgroundImageBlur'];
const PHOTO = { w: 528, h: 206 }, ROWS = [10, 9, 9, 5], SIDES: [Side, string][] = [['portrait', 'Portrait'], ['landscape', 'Landscape']];
// Keeps a handle's whole dot inside the photo.
const keep = (f: number) => `clamp(calc(var(--wb-handle) / 2), ${f * 100}%, calc(100% - var(--wb-handle) / 2))`;
const BR = 'theme.backgroundImageBrightness', OP = 'theme.backgroundImageOpacity', BL = 'theme.backgroundImageBlur';

function Slot({ side, name }: { side: Side; name: string }) {
  const s = useStore(), { theme: t, ti } = cur(s), b64 = background(t, side);
  return <span className="xo-slot"><b>{name}</b>{b64 ? sizeText(byteSize(b64)) : 'none'}
    <span className="wb-seg"><Pick label={`${b64 ? 'Replace' : 'Add'} ${name.toLowerCase()} photo`} onPick={v => s.edit(d => setBackground(d.themes[ti], side, v))}>{b64 ? 'Replace' : 'Add'}</Pick>
      {b64 && <button aria-label={`Remove ${name.toLowerCase()} photo`} onClick={() => s.edit(d => clearBackground(d.themes[ti], side))}>Remove</button>}</span></span>;
}

export function BackgroundImage() {
  const p = usePreview(), t = p.theme, photo = useRef<HTMLDivElement>(null);
  const br = useSlide(BR, 0.8 / PHOTO.w, 'x', 1), op = useSlide(OP, -1 / PHOTO.h, 'y', 1), bl = p.get(BL), blur = bl.value ?? 0;
  const first = background(t, 'portrait') ?? background(t, 'landscape');
  useEffect(() => {
    const el = photo.current, step = (e: WheelEvent) => { e.preventDefault(); p.put(BL, blur + Math.sign(e.deltaY)); };
    el?.addEventListener('wheel', step, { passive: false });
    return () => el?.removeEventListener('wheel', step);
  });
  const bright = br.shown, pct = (v: number) => `${Math.round(v * 100)}%`;
  return <div className="xo-tw xo-s-photo">
    <div ref={photo} className="xo-photo" style={{ width: PHOTO.w, height: PHOTO.h }}>
      {first ? <img alt="" src={toUrl(first)} style={{ opacity: op.shown, filter: `brightness(${bright}) blur(${blur}px)` }} /> : <p className="xo-d-empty">No photo yet. Choose Add to put one behind the keys.</p>}
      <div className="xo-slots">{SIDES.map(([side, name]) => <Slot key={side} side={side} name={name} />)}</div>
      <div className="xo-bgkeys">{ROWS.map((n, r) => <div key={r} className="xo-bgrow" data-inset={r === 1 || r === 2}>{Array.from({ length: n }, (_, i) => <span key={i} className="xo-pkkey" style={look(t, STATES[0])} />)}</div>)}</div>
      <Spot label="Drag on the photo" at={[keep((bright - 0.2) / 0.8), keep(1 - op.shown)]} a={br} b={op} />
      <span className="xo-ttag xo-ph-b" data-flip={bright > 0.6} style={{ left: `${(bright - 0.2) / 0.8 * 100}%`, top: `${(1 - op.shown) * 100}%` }}><Readout f={BR} pre="brightness" /></span>
      <span className="xo-ttag xo-ph-o"><Readout f={OP} pre="opacity" /></span>
    </div>
    <div className="xo-ph-bars">
      <span className="xo-tlabel">Opacity</span><Bar label="Opacity" help={helpId(OP)} v={op.shown} min={0} max={1} step={0.01} w={64} on={v => p.put(OP, v)} /><span className="xo-tvalue">{pct(op.shown)}</span>
      <span className="xo-tlabel">Brightness</span><Bar label="Brightness" help={helpId(BR)} v={bright} min={0.2} max={1} step={0.01} w={64} on={v => p.put(BR, v)} /><span className="xo-tvalue">{pct(bright)}</span>
      <span className="xo-tlabel">Blur</span><Bar label="Blur" help={helpId(BL)} v={blur} min={0} max={25} step={1} w={64} on={v => p.put(BL, v)} /><span className="xo-tvalue">{blur}</span>
    </div>
    <p className="xo-ph-hint">Drag across the photo for brightness, up and down for opacity. The mouse wheel sets blur.</p>
  </div>;
}
