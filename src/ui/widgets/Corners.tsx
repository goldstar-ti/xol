// The board outline with a dot on each corner, and the radius of each key shape. Board values are settings; key shapes belong to the theme.
import { css } from '../../lib/colour';
import { Field } from '../Field';
import { usePreview } from '../../lib/preview';
import { Head } from '../wb';
import { look, STATES } from './KeyStates';

const CORNERS = [['TOP_LEFT', 'Top left'], ['TOP_RIGHT', 'Top right'], ['BOTTOM_LEFT', 'Bottom left'], ['BOTTOM_RIGHT', 'Bottom right']] as const;
const BOARD = ['board_corner_top', 'board_corner_bottom', 'board_inverse_corner'];
const SHAPES = [['Key', 'keyCornerRadiusDp', 0], ['Modifier', 'modifierKeyCornerRadiusDp', 1], ['Action', 'actionKeyCornerRadiusDp', 2]] as const;
export const FIELDS = ['board_corners', ...BOARD, ...SHAPES.map(s => `theme.${s[1]}`)];

export function Corners() {
  const p = usePreview(), t = p.theme, on: string[] = p.get('board_corners').value ?? CORNERS.map(c => c[0]);
  const toggle = (c: string) => { const next = CORNERS.map(x => x[0]).filter(x => (x === c) !== on.includes(x)); p.put('board_corners', next.length === CORNERS.length ? null : next); };
  const r = (c: string, f: string) => on.includes(c) ? p.get(f).value ?? 0 : 0, top = (c: string) => r(c, 'board_corner_top'), bottom = (c: string) => r(c, 'board_corner_bottom');
  return <div className="xo-pane">
    <section className="xo-block"><Head title="Board outline" note="Settings" />
      <div className="xo-cboard" style={{ ...look(t, STATES[0]), background: css(t?.boardBackground, 'var(--wb-hud)'), borderRadius: `${top('TOP_LEFT')}px ${top('TOP_RIGHT')}px ${bottom('BOTTOM_RIGHT')}px ${bottom('BOTTOM_LEFT')}px` }}>
        {[0, 1].map(n => <div key={n} className="xo-minirow">{Array.from({ length: 8 }, (_, i) => <span key={i} className="xo-mini" />)}</div>)}
        {CORNERS.map(([c, name]) => { const state = on.includes(c) ? 'rounded' : 'square'; return <button key={c} className="xo-dot" data-at={c} aria-pressed={on.includes(c)}
          aria-label={`${name} corner, ${state}`} title={`${name} corner, ${state}`} onClick={() => toggle(c)} />; })}
      </div>
      {BOARD.map(f => <Field row key={f} {...p.props(f)} />)}</section>
    <fieldset className="xo-block" disabled={!t}><Head title="Key shapes" note="Theme" />
      {SHAPES.map(([name, f, n]) => <div key={f} className="xo-shape">
        <span className="wb-key" role="img" aria-label={`${name} key shape`} style={{ ...look(t, STATES[n]), borderRadius: `${(t?.[f] as number | null) ?? 8}px` }}>{STATES[n].glyph}</span>
        <Field row {...p.props(`theme.${f}`)} /></div>)}
    </fieldset>
  </div>;
}
