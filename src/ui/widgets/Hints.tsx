// The key in the theme's colours. Drag the dashed hint box to shift the hint, and the arrow to shift the label.
import { useRef } from 'react';
import { SCALE } from '../../lib/geom';
import { hintDrag, labelDrag } from '../../lib/keyedit';
import { hintOf } from '../../lib/keytable';
import type { Key, Obj } from '../../lib/types';
import { Handle } from '../wb';

type Props = { keys: Key[]; look: React.CSSProperties; shift(fn: (k: Key) => Obj): void };

export function Hints({ keys, look, shift }: Props) {
  const k = keys[0], face = useRef<HTMLDivElement>(null);
  return <div className="wb-stage xo-hintstage">
    <div className="xo-arrow" style={{ transform: `translateY(calc(var(--wb-key-h) * ${k.labelShiftY ?? 0}))` }}>
      <span aria-hidden="true">↕</span>
      <Handle label="Label shift Y" left="50%" onDrag={(_, dy) => shift(x => labelDrag(x, dy, face.current!.offsetHeight))} />
    </div>
    <div ref={face} className="wb-key xo-hintkey" style={look}>
      <span>{k.label}</span>
      <div className="xo-hintbox" style={{ transform: `translate(${(k.hintShiftXDp ?? 0) * SCALE}px, ${(k.hintShiftYDp ?? 0) * SCALE}px)` }}>
        <span>{hintOf(k)}</span>
        <Handle label="Hint position" left="50%" onDrag={(dx, dy) => shift(x => hintDrag(x, dx, dy))} />
      </div>
    </div>
  </div>;
}
