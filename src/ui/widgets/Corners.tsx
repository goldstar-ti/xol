// The board outline with a dot on each corner, and the radius of each key shape. Board values are settings; key shapes belong to the theme.
import { css } from '../../lib/colour';
import { Field } from '../Field';
import { usePreview } from '../../lib/preview';
import { look, STATES } from './KeyStates';

const CORNERS = [['TOP_LEFT', 'Top left'], ['TOP_RIGHT', 'Top right'], ['BOTTOM_LEFT', 'Bottom left'], ['BOTTOM_RIGHT', 'Bottom right']] as const;
const BOARD = [['board_corner_top', 'Top'], ['board_corner_bottom', 'Bottom'], ['board_inverse_corner', 'Inverse']] as const;
const SHAPES = [['Key', 'keyCornerRadiusDp', 0], ['Modifier', 'modifierKeyCornerRadiusDp', 1], ['Action', 'actionKeyCornerRadiusDp', 2]] as const;
export const FIELDS = ['board_corners', ...BOARD.map(b => b[0]), ...SHAPES.map(s => `theme.${s[1]}`)];

export function Corners() {
  const p = usePreview(), t = p.theme, on: string[] = p.get('board_corners').value ?? CORNERS.map(c => c[0]);
  const toggle = (c: string) => { const next = CORNERS.map(x => x[0]).filter(x => (x === c) !== on.includes(x)); p.put('board_corners', next.length === CORNERS.length ? null : next); };
  const r = (c: string, f: string) => on.includes(c) ? p.get(f).value ?? 0 : 0, top = (c: string) => r(c, 'board_corner_top'), bottom = (c: string) => r(c, 'board_corner_bottom');
  return <div className="xo-corners">
    <div className="xo-cboard" style={{ ...look(t, STATES[0]), background: css(t?.boardBackground, 'var(--wb-hud)'), borderRadius: `${top('TOP_LEFT')}px ${top('TOP_RIGHT')}px ${bottom('BOTTOM_RIGHT')}px ${bottom('BOTTOM_LEFT')}px` }}>
      {[0, 1].map(n => <div key={n} className="xo-minirow">{Array.from({ length: 6 }, (_, i) => <span key={i} className="xo-mini" />)}</div>)}
      {CORNERS.map(([c, name]) => { const state = on.includes(c) ? 'rounded' : 'square'; return <button key={c} className="xo-dot" data-at={c} aria-pressed={on.includes(c)}
        aria-label={`${name} corner, ${state}`} title={`${name} corner, ${state}`} onClick={() => toggle(c)} />; })}
    </div>
    <div className="xo-block" role="group" aria-label="Board outline, a setting">
      {BOARD.map(([f, name]) => <div key={f} className="xo-cf"><span>{name}</span><Field compact {...p.props(f)} /></div>)}</div>
    <fieldset className="xo-block xo-shapes" disabled={!t} aria-label="Key shapes, from the theme">
      {SHAPES.map(([name, f, n]) => <div key={f} className="xo-cf">
        <span className="wb-key" role="img" aria-label={`${name} key shape`} style={{ ...look(t, STATES[n]), borderRadius: `${(t?.[f] as number | null) ?? 8}px` }}>{STATES[n].glyph}</span>
        <Field compact {...p.props(`theme.${f}`)} /></div>)}
    </fieldset>
  </div>;
}
