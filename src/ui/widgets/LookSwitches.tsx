// Choices, not numbers. Each one redraws the small phone preview the moment you pick it.
import { useState, type CSSProperties } from 'react';
import { css } from '../../lib/colour';
import { usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { look, STATES } from './KeyStates';
import { UNSURE } from './kit';
import { DRAWN, HINTS, hintAt, matrixOf, named, PLACEMENTS, SHAPES, shapeStyle, VISION, VISION_MATRICES, visionFilter } from './looks';

export const FIELDS = ['theme.keyShape', 'hint_corner', 'theme.popupPlacement', 'color_vision_filter', 'high_contrast_keys'];
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '?, .↵'], HINT_ROW = '1234567890';
const NINE = SHAPES.filter(s => s in DRAWN), enumField = (k: string) => ({ k, t: 'enum' as const, g: '', opts: [] as string[], nullable: true });

export function LookSwitches() {
  const p = usePreview(), t = p.theme, [all, setAll] = useState(false), shape: string = p.get('theme.keyShape').value ?? 'ROUNDED', hint: string = p.get('hint_corner').value ?? 'TOP_END';
  const place = p.get('theme.popupPlacement').value, vision: string = p.get('color_vision_filter').value ?? 'NONE', contrast = !!p.get('high_contrast_keys').value, [hx, hy] = hintAt(hint);
  const board = { background: css(t?.boardBackground, 'var(--wb-hud)'), filter: visionFilter(vision) }, look0 = look(t, STATES[0]);
    return <div className="xo-tw xo-s-looks">
    <svg className="xo-ls-defs" aria-hidden="true">{VISION_MATRICES.map(v => <filter key={v} id={`xo-cv-${v.toLowerCase()}`}><feColorMatrix type="matrix" values={matrixOf(v)} /></filter>)}</svg>
    <div className="xo-ls-left">
      <fieldset className="xo-ls-group" disabled={!t}><legend>Key shape</legend>
        <div className="xo-ls-shapes">{(all ? SHAPES : NINE).map(s => <button key={s} className="xo-ls-shape" aria-label={named(s)} title={named(s)} aria-pressed={s === shape} onClick={() => p.put('theme.keyShape', s)}>
          {s in DRAWN ? <span className="xo-ls-swatch" data-wide={s === 'OVAL'} style={{ ...look0, ...shapeStyle(s) }} /> : <span>{named(s)}</span>}</button>)}</div>
        <button className="wb-btn" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? 'Show fewer shapes' : `Show all ${SHAPES.length} shapes`}</button></fieldset>
      <div className="xo-ls-group"><b>Hint corner</b>
        <div className="xo-ls-keymock" style={look0}>r<span className="xo-ls-hint" style={{ '--hx': hx, '--hy': hy } as CSSProperties}>4</span>
          {HINTS.map(h => { const [x, y] = hintAt(h); return <button key={h} className="xo-ls-corner" aria-pressed={h === hint} aria-label={`Hint corner ${named(h).toLowerCase()}`} title={`Hint corner ${named(h).toLowerCase()}`}
            style={{ '--hx': x, '--hy': y } as CSSProperties} onClick={() => p.put('hint_corner', h)} />; })}</div>
        <span className="xo-gnote">Click a corner of the key. Start and end follow the writing direction.</span></div>
      <label className="xo-ls-group"><b>Popup placement</b><Field compact name="Popup placement" f={enumField('popupPlacement')} pairs={PLACEMENTS} value={place} onChange={v => p.put('theme.popupPlacement', v)} /></label>
      <label className="xo-ls-line"><b>High contrast keys</b><input className="wb-toggle" type="checkbox" checked={contrast} onChange={e => p.put('high_contrast_keys', e.target.checked)} /></label>
    </div>
    <div className="xo-ls-right"><b>Phone preview</b>
      <div className="xo-ls-phone" data-contrast={contrast} data-hint={hint} style={board}>
        {ROWS.map((row, r) => <div key={r} className="xo-ls-krow">{r === 2 && <span className="xo-ls-key" data-w="1.5" style={look(t, STATES[1])}>⇧</span>}
          {[...row].map((c, i) => <span key={i} className="xo-ls-key" data-pressed={r === 1 && c === 'f'} data-w={c === ' ' ? 5 : 1} style={{ ...look0, ...shapeStyle(shape) }}>{c.trim()}
            {r === 0 && <span className="xo-ls-khint" style={{ '--hx': hx, '--hy': hy } as CSSProperties}>{HINT_ROW[i]}</span>}
            {r === 1 && c === 'f' && <span className="xo-ls-pop" data-at={place === 'float' ? 'float' : 'key'} style={look(t, STATES[4])}>f</span>}</span>)}
          {r === 2 && <span className="xo-ls-key" data-w="1.5" style={look(t, STATES[1])}>⌫</span>}</div>)}
      </div>
      <label className="xo-ls-group"><b>Colour vision filter</b><span title={UNSURE}><Field compact name="Colour vision filter" f={{ ...enumField('color_vision_filter'), nullable: false }} pairs={VISION} value={vision} onChange={v => p.put('color_vision_filter', v)} /></span></label>
      <span className="xo-gnote">Every choice here redraws the preview at once. Only these four filter names are confirmed on the phone.</span></div>
  </div>;
}
