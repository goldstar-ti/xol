// Size each kind of text where it appears, and tune a variable font. Drag a lime corner to scale the text it frames.
import type { CSSProperties, ReactNode } from 'react';
import { css } from '../../lib/colour';
import { range, usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { look, STATES } from './KeyStates';
import { px, Readout, UNSURE } from './kit';
import { along, AXES, axisOf, parseAxes, variation, withAxis, type Path } from './looks';
import { Dot, useAmount, useText } from './lookkit';
import { Bar, Num } from './themekit';

export const FIELDS = ['font_scale', 'hint_font_scale', 'popup_font_scale', 'suggestion_text_scale', 'font_axes', 'key_font_id', 'theme.boldKeyLabels'];
// Each text's size in px at x1 and the width and height of its frame in ems.
const SIZES = { label: { f: 'font_scale', name: 'Label size', F: 54, A: 0.96, B: 1.26 }, hint: { f: 'hint_font_scale', name: 'Hint size', F: 20, A: 1.3, B: 1.4 },
  popup: { f: 'popup_font_scale', name: 'Popup letter size', F: 48, A: 0.92, B: 1.21 }, words: { f: 'suggestion_text_scale', name: 'Suggestion text size', F: 17, A: 3.3, B: 1.41 } };
type Size = (typeof SIZES)[keyof typeof SIZES];

// Text whose size follows `r.f`. The frame is centred on the element and its top-right corner is the handle.
function Sized({ r, cls, style, children }: { r: Size; cls: string; style?: CSSProperties; children?: ReactNode }) {
  const g = range(r.f)!, half = (s: number) => [r.A * r.F * s / 2, -r.B * r.F * s / 2] as const, path: Path = { dir: 'd', a: half(g.min!), b: half(g.max!) };
  const a = useAmount(r.f, path), [dx, dy] = along(path, a.shown, a.min, a.max);
  return <span className={cls} style={{ ...style, fontSize: px(r.F * a.shown) }}>{children}
    <span className="xo-fs-frame" style={{ width: px(2 * dx), height: px(-2 * dy) }} />
    <Dot label={r.name} at={[`calc(50% + ${px(dx)})`, `calc(50% + ${px(dy)})`]} a={a} /></span>;
}

const Tag = ({ f, pre }: { f: string; pre: string }) => <span className="xo-fs-tag"><Readout f={f} pre={pre} /></span>;

function Axis({ name, axis, font, raw }: { name: string; axis: 'wght' | 'wdth'; font: string; raw: unknown }) {
  const p = usePreview(), g = AXES[axis], v = axisOf(raw, font, axis), set = (n: number) => p.put('font_axes', withAxis(raw, font, axis, Math.min(g.max, Math.max(g.min, n))));
  return <div className="xo-fs-axis"><span className="xo-tlabel">{name}</span>
    <Bar label={`${name} axis`} help="setting:font_axes" hint={UNSURE} v={v ?? g.rest} min={g.min} max={g.max} step={g.step} w={150} on={set} />
    <Num label={`${name} axis`} help="setting:font_axes" hint={UNSURE} value={v ?? g.rest} show={v == null ? 'Default' : String(v)} on={raw => Number.isFinite(+raw) && set(+raw)} /></div>;
}

export function Fonts() {
  const p = usePreview(), t = p.theme, raw = p.get('font_axes').value, font = String(p.get('key_font_id').value ?? 'default'), axes = parseAxes(raw)[font]?.keys;
  const face = { ...look(t, STATES[0]) }, pop = { ...look(t, STATES[4]) }, strip = { '--key-bg': css(t?.boardBackground, 'var(--wb-hud)'), '--key-fg': css(t?.keyText, 'var(--wb-panel)') } as CSSProperties;
  return <div className="xo-tw xo-s-fonts" style={{ fontVariationSettings: variation(axes) }}>
    <div className="xo-fs-top">
      <div className="xo-fs-cell"><Sized r={SIZES.label} cls="xo-fs-tile" style={face}>r<Sized r={SIZES.hint} cls="xo-fs-hint">4</Sized></Sized>
        <div className="xo-fs-tags"><Tag f="font_scale" pre="label" /><Tag f="hint_font_scale" pre="hint" /></div></div>
      <div className="xo-fs-cell"><Sized r={SIZES.popup} cls="xo-fs-pop" style={pop}>r</Sized><Tag f="popup_font_scale" pre="popup" /></div>
      <div className="xo-fs-cell xo-fs-wide"><Sized r={SIZES.words} cls="xo-fs-strip" style={strip}><i>help</i>hello<i>held</i></Sized><Tag f="suggestion_text_scale" pre="suggestions" /></div>
    </div>
    <div className="xo-fs-low">
      <div className="xo-fs-axes">
        <p className="xo-fs-head"><b>Variable font axes</b><span className="xo-gnote">The axes come from the font you choose.</span></p>
        <label className="xo-fs-axis"><span className="xo-tlabel">Font</span><Field compact name="Font" {...useText('key_font_id')} /></label>
        <Axis name="Weight" axis="wght" font={font} raw={raw} /><Axis name="Width" axis="wdth" font={font} raw={raw} />
      </div>
      <div className="xo-fs-side"><span className="xo-fs-sample">Aa 123</span>
        <button className="wb-btn" aria-pressed={!!t?.boldKeyLabels} disabled={!t} data-tip={t ? 'Follows the setting until you change it' : 'Open a theme to set this'} onClick={() => p.put('theme.boldKeyLabels', !t?.boldKeyLabels)}>Bold labels</button></div>
    </div>
  </div>;
}
