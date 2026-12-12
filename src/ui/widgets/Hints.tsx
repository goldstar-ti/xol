// The key in the theme's colours. Drag the dashed hint box to shift the hint, and the arrow to shift the label.
import { hintDrag, labelDrag } from '../../lib/keyedit';
import { hintOf } from '../../lib/keytable';
import type { Key, Obj } from '../../lib/types';
import { Handle } from '../wb';

type Props = { keys: Key[]; look: React.CSSProperties; shift(fn: (k: Key) => Obj): void };

export function Hints({ keys, look, shift }: Props) {
  const k = keys[0];
  return <div className="wb-stage xo-stage">
    <div className="xo-arrow" style={{ transform: `translateY(${k.labelShiftY ?? 0}px)` }}>
      <span aria-hidden="true">↕</span>
      <Handle label="Label shift Y" left="50%" onDrag={(_, dy) => shift(x => labelDrag(x, dy))} />
    </div>
    <div className="wb-key xo-hintkey" style={look}>
      <span>{k.label}</span>
      <div className="xo-hintbox" style={{ transform: `translate(${k.hintShiftXDp ?? 0}px, ${k.hintShiftYDp ?? 0}px)` }}>
        <span>{hintOf(k)}</span>
        <Handle label="Hint position" left="50%" onDrag={(dx, dy) => shift(x => hintDrag(x, dx, dy))} />
      </div>
    </div>
  </div>;
}
