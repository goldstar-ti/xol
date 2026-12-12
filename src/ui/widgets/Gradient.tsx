// A gradient for the board or the keys. Turn the dial for the angle and slide colour stops along the bar.
import { useState } from 'react';
import { css } from '../../lib/colour';
import { usePreview } from '../../lib/preview';
import { Handle, Seg } from '../wb';
import { look, STATES } from './KeyStates';
import { px, UNSURE } from './kit';
import { dialPoint, gradientCss, newGradient, TYPES, type Gradient as G } from './mapping';
import { Stops } from './Stops';
import { Num, useTurn } from './themekit';

export const FIELDS = ['theme.boardGradient', 'theme.keyGradient', 'theme.keyGradientEveryKey'];
const DIAL = 58, TABS = ['Board', 'Keys'], NAMES = TYPES.map(t => t[0] + t.slice(1).toLowerCase());
const START = 0xFF303849, END = 0xFF4C8DF6;

export function Gradient() {
  const p = usePreview(), t = p.theme, [tab, setTab] = useState('Board'), f = tab === 'Board' ? 'theme.boardGradient' : 'theme.keyGradient';
  const g: G | null = p.get(f).value ?? null, put = (patch: Partial<G>) => g && p.put(f, { ...g, ...patch });
  const turn = useTurn(g?.angleDeg ?? 45, a => put({ angleDeg: a }), DIAL), every = !!p.get('theme.keyGradientEveryKey').value;
  const [x, y] = dialPoint(g?.angleDeg ?? 45, DIAL), paint = g ? { backgroundImage: gradientCss(g) } : undefined;
  return <div className="xo-tw xo-s-gradient">
    <div className="xo-g-top">
      <Seg label="Gradient for" options={TABS} value={tab} onChange={setTab} />
      {g && <Seg label="Gradient type" options={NAMES} value={NAMES[TYPES.indexOf(g.type)] ?? NAMES[0]} onChange={v => put({ type: TYPES[NAMES.indexOf(v)] })} />}
    </div>
    <div className="xo-g-board" style={{ backgroundColor: css(t?.boardBackground, 'var(--wb-hud)'), ...(tab === 'Board' && paint) }}>
      {[0, 1, 2, 3].map(r => <div key={r} className="xo-g-row">{Array.from({ length: 7 }, (_, i) => <span key={i} style={{ ...look(t, STATES[0]), ...(tab === 'Keys' && paint) }} />)}</div>)}
    </div>
    {g ? <>
      <div className="xo-dial"><span className="xo-dial-hub" />
        <span className="xo-spot" style={{ left: px(DIAL + x), top: px(DIAL + y) }}><Handle label="Gradient angle" onDrag={turn.drag} onEnd={turn.end} /></span></div>
      <span className="xo-ttag xo-g-angle"><Num label="Gradient angle" value={g.angleDeg} show={`${g.angleDeg}°`} hint={UNSURE} on={raw => Number.isFinite(+raw) && put({ angleDeg: ((Math.round(+raw) % 360) + 360) % 360 })} /></span>
      <div className="xo-g-side"><Stops g={g} set={colors => put({ colors })} />
        <div className="xo-g-foot">
          {tab === 'Keys' && <label><input className="wb-toggle" type="checkbox" checked={every} onChange={e => p.put('theme.keyGradientEveryKey', e.target.checked)} />Repeat on every key</label>}
          <button className="wb-btn" onClick={() => p.put(f, null)}>Remove gradient</button></div></div>
    </> : <div className="xo-g-side xo-g-empty">
      <p className="xo-gnote">{tab === 'Board' ? 'The board has one flat colour.' : 'The keys use their own colours.'} Add a gradient to blend two colours.</p>
      <button className="wb-btn wb-btn-primary" onClick={() => p.put(f, newGradient(t?.[tab === 'Board' ? 'boardBackground' : 'keyBackground'] ?? START, END))}>Add gradient</button></div>}
  </div>;
}
