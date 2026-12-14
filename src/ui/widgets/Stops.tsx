// The colour stops of a gradient on one bar. Drag a stop along it to reorder, drag it well off to remove it, click the bar to add one.
import { useState } from 'react';
import { toApp } from '../../lib/display';
import { Field } from '../Field';
import { Handle } from '../wb';
import { px } from './kit';
import { addStop, dropStop, gradientCss, moveStop, stopAt, STOPS, type Gradient } from './mapping';

export const BAR = { w: 172, off: 30 };
const COLOUR = { k: 'stop', t: 'colour', g: '', nullable: false } as const;

// What a key does to the stop at `i`: Insert or plus adds one beside it, Delete removes it. Null for any other key.
export function stopKey(colors: number[], i: number, key: string): number[] | null {
  if (i < 0) return null;
  if (key === 'Delete') return dropStop(colors, i);
  return key === 'Insert' || key === '+' || key === '=' ? addStop(colors, (i + (i < colors.length - 1 ? 0.5 : -0.5)) / (colors.length - 1)) : null;
}

export function Stops({ g, set }: { g: Gradient; set(colors: number[]): void }) {
  const [live, setLive] = useState<{ i: number; x: number; y: number } | null>(null), n = g.colors.length;
  const bar = gradientCss({ ...g, type: 'LINEAR', angleDeg: 90 });
  const frac = (i: number) => live?.i === i ? Math.min(1, Math.max(0, stopAt(i, n) + live.x / BAR.w)) : stopAt(i, n);
  const drag = (i: number) => (dx: number, dy: number, key?: boolean) => {
    if (key) return set(moveStop(g.colors, i, stopAt(i, n) + Math.sign(dx) / (n - 1)));
    setLive(l => ({ i, x: (l?.x ?? 0) + dx, y: (l?.y ?? 0) + dy }));
  };
  const end = (i: number) => () => {
    if (live) set(Math.abs(live.y) > BAR.off ? dropStop(g.colors, i) : moveStop(g.colors, i, frac(i)));
    setLive(null);
  };
  return <>
    <div className="xo-gbar" style={{ width: px(BAR.w), background: bar }} data-tip="Click the bar to add a stop"
      onKeyDown={e => { const out = stopKey(g.colors, [...e.currentTarget.children].indexOf(e.target as Element), e.key); if (out) { e.preventDefault(); if (out !== g.colors) set(out); } }}
      onClick={e => { if (e.target === e.currentTarget) set(addStop(g.colors, toApp(e.clientX - e.currentTarget.getBoundingClientRect().left) / BAR.w)); }}>
      {g.colors.map((_, i) => <Handle key={i} label={`Colour stop ${i + 1}`} left={`${frac(i) * 100}%`} onDrag={drag(i)} onEnd={end(i)} />)}
    </div>
    <p className="xo-gnote">Drag a stop along the bar. Drag it off to remove it. Click the bar to add one, up to {STOPS.max}. With a stop focused, press Insert to add one beside it and Delete to remove it.</p>
    <div className="xo-gcolours">{g.colors.map((c, i) => <div key={i} className="xo-gcolour" data-tip={`Colour ${i + 1}`}>
      <Field compact f={COLOUR} value={c} onChange={v => v != null && set(g.colors.map((x, j) => j === i ? v : x))} /></div>)}</div>
  </>;
}
