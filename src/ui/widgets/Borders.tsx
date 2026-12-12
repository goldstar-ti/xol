// Edge thickness and shadow depth on each surface. Pull a dashed outline outwards for border width, and the stem down for a deeper shadow.
import { css } from '../../lib/colour';
import { usePreview } from '../../lib/preview';
import { look, STATES } from './KeyStates';
import { px, Readout, UNSURE } from './kit';
import { Dot, useAmount } from './lookkit';

const T = 'theme.', OUT = 5, BW = 2, EL = 1.5, STEM = 20, MAX_BORDER = 4;
type Surface = { id: string; name: string; face: number; glyph: string; bw?: string; el?: string; edge?: string };
const SURFACES: Surface[] = [
  { id: 'key', name: 'Key', face: 0, glyph: 'a', bw: 'keyBorderWidthDp', el: 'keyElevationDp', edge: 'keyBorderColor' },
  { id: 'popup', name: 'Popup', face: 4, glyph: '@', bw: 'popupBorderWidthDp', el: 'popupElevationDp', edge: 'popupBorderColor' },
  { id: 'tool', name: 'Tool', face: 1, glyph: 'Aa', bw: 'toolBorderWidthDp', el: 'toolElevationDp', edge: 'keyBorderColor' },
  { id: 'chip', name: 'Chip', face: 0, glyph: 'word', bw: 'chipBorderWidthDp', edge: 'keyBorderColor' },
  { id: 'card', name: 'Card', face: 4, glyph: 'card', el: 'cardElevationDp' },
];
export const FIELDS = SURFACES.flatMap(s => [s.bw, s.el]).filter((f): f is string => !!f).map(f => T + f);

// Border width is not confirmed on the phone: the source has no range, and importers cap it at 4 dp.
function Edge({ f, label }: { f: string; label: string }) {
  const a = useAmount(f, { dir: 'x', a: [0, 0], b: [MAX_BORDER * BW, 0] }, { min: 0, max: MAX_BORDER, step: 0.5, rest: 0 });
  return <Dot label={label} note={UNSURE} at={[`calc(100% + ${px(OUT + a.shown * BW)})`, '50%']} a={a} />;
}

function Depth({ f, label }: { f: string; label: string }) {
  const a = useAmount(f, { dir: 'y', a: [0, 0], b: [0, 16 * EL] }, { rest: 0 }), drop = px(STEM + a.shown * EL);
  return <><span className="xo-bd-stem" style={{ height: drop }} /><Dot label={label} at={['50%', `calc(100% + ${drop})`]} a={a} /></>;
}

function Column({ s }: { s: Surface }) {
  const p = usePreview(), t = p.theme, num = (f?: string) => f ? Number(p.get(T + f).value ?? 0) : 0, bw = num(s.bw) * BW, el = num(s.el) * EL;
  return <div className="xo-bd-col">
    <div className="xo-bd-s" data-s={s.id}>
      <span className="xo-bd-face" style={{ ...look(t, STATES[s.face]), borderWidth: px(bw), borderColor: css(s.edge ? t?.[s.edge] as number | null : null, 'var(--wb-faint)'), boxShadow: el ? `0 ${px(el)} ${px(el * 2)} var(--xo-bd-shadow)` : undefined }}>{s.glyph}</span>
      {s.bw && <span className="xo-bd-dash" style={{ inset: px(-(OUT + bw)) }} />}
      {s.bw && <Edge f={T + s.bw} label={`${s.name} border width`} />}
      {s.el && <Depth f={T + s.el} label={`${s.name} elevation`} />}
    </div>
    <b className="xo-bd-name">{s.name}</b>
    {s.bw && <span className="xo-bd-val"><Readout f={T + s.bw} pre="border" /></span>}
    {s.el && <span className="xo-bd-val"><Readout f={T + s.el} pre="elevation" /></span>}
  </div>;
}

export function Borders() {
  const t = usePreview().theme;
  return <div className="xo-tw xo-s-borders"><div className="xo-bd-scene" style={{ background: css(t?.boardBackground, 'var(--wb-hud)') }}>
    <p className="xo-bd-cap">Pull the dashed outline outwards for border width. Pull the stem down for a deeper shadow.</p>
    <div className="xo-bd-row">{SURFACES.map(s => <Column key={s.id} s={s} />)}</div>
  </div></div>;
}
