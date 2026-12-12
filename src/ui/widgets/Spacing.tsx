// A strip of the board with two rows of keys. Drag a lime gap mark or a hatched side band; each field sits under what it changes.
import { useRef } from 'react';
import { css } from '../../lib/colour';
import { usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { Handle } from '../wb';
import { look, STATES } from './KeyStates';

export const FIELDS = ['theme.sidePadLeftScale', 'theme.sidePadScale', 'key_gap_column_scale', 'key_gap_row_scale', 'key_gap_scale', 'theme.sidePadRightScale'];
const SIDE = 0.04, COL_PX = 8, ROW_PX = 6;
const hundredth = (n: number) => Math.round(n * 100) / 100;

export function Spacing() {
  const p = usePreview(), t = p.theme, strip = useRef<HTMLDivElement>(null), num = (f: string) => p.get(f).value as number | undefined;
  const all = num('key_gap_scale') ?? 1, colScale = num('key_gap_column_scale') ?? 1, rowScale = num('key_gap_row_scale') ?? 1;
  const both = num('theme.sidePadScale') ?? SIDE, left = num('theme.sidePadLeftScale') ?? both, right = num('theme.sidePadRightScale') ?? both;
  const side = (f: string, from: number, dx: number) => p.put(f, hundredth(from + dx / (strip.current?.clientWidth || 1)));
  const unit = (px: number) => px * (all || 1);
  const line = (gapRow: boolean) => <div className={gapRow ? 'xo-line' : 'xo-line xo-line-keys'} style={gapRow ? { height: rowScale * all * ROW_PX } : undefined}>
    {Array.from({ length: 9 }, (_, i) => i % 2
      ? <span key={i} className={i === 3 ? 'xo-colgap xo-mark' : 'xo-colgap'} style={{ width: colScale * all * COL_PX }}>
        {gapRow && i === 3 && <Handle label="Column gap" left="50%" onDrag={dx => p.put('key_gap_column_scale', hundredth(colScale + dx / unit(COL_PX)))} />}</span>
      : <span key={i} className={gapRow ? i === 6 ? 'xo-gap xo-mark' : 'xo-gap' : 'xo-mini'}>
        {gapRow && i === 6 && <Handle label="Row gap" left="50%" onDrag={(_, dy) => p.put('key_gap_row_scale', hundredth(rowScale + dy / unit(ROW_PX)))} />}</span>)}
  </div>;
  return <fieldset className="xo-pane" disabled={!t}>
    <div ref={strip} className="xo-strip-board" style={{ background: css(t?.boardBackground, 'var(--wb-hud)'), ...look(t, STATES[0]) }}>
      <span className="xo-side xo-side-start" style={{ width: `${left * 100}%` }}><Handle label="Left side padding" left="100%" onDrag={dx => side('theme.sidePadLeftScale', left, dx)} /></span>
      <span className="xo-side xo-side-end" style={{ width: `${right * 100}%` }}><Handle label="Right side padding" left="0%" onDrag={dx => side('theme.sidePadRightScale', right, -dx)} /></span>
      <div className="xo-keyrows" style={{ paddingInline: `${left * 100}% ${right * 100}%` }}>{line(false)}{line(true)}{line(false)}</div>
    </div>
    <div className="xo-block">{FIELDS.map(f => <Field row key={f} {...p.props(f)} />)}</div>
  </fieldset>;
}
