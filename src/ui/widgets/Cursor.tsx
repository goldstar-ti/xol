// Slide along the space bar, or away from backspace, and watch a caret move through a sample line. Drag a lime dot to set how far each step is.
import { useRef, useState, type PointerEvent } from 'react';
import { toApp } from '../../lib/display';
import { look, STATES } from './KeyStates';
import { Pin, px, Readout, Spot, useSlide } from './kit';
import { usePreview } from '../../lib/preview';

export const FIELDS = ['space_cursor_step_dp', 'space_cursor_top_speed', 'backspace_char_step_dp', 'backspace_word_step_dp'];
const SAMPLE = 'The quick brown fox jumps over the lazy dog.', START = 42;
export const Z = 1.6;
// A position kept `room` px short of the ruler's right end.
const near = (v: number, room: number) => `min(${px(v)}, calc(100% - ${px(room)}))`;

const bound = (v: number, hi: number) => Math.min(hi, Math.max(0, v));
// The caret after sliding `travel` px along the space bar, one character per step.
export const forward = (from: number, travel: number, stepDp: number, len: number) => bound(from + Math.trunc(travel / (stepDp * Z)), len);
const wordStart = (s: string, i: number) => { let j = i; while (j > 0 && s[j - 1] === ' ') j--; while (j > 0 && s[j - 1] !== ' ') j--; return j; };
// The caret after sliding `travel` px away from backspace: a character per step, then a word per word step.
export function backward(s: string, from: number, travel: number, charDp: number, wordDp: number) {
  if (travel <= 0) return from;
  if (travel < wordDp * Z) return bound(from - Math.trunc(travel / (charDp * Z)), s.length);
  let i = from;
  for (let n = 1 + Math.trunc((travel - wordDp * Z) / (wordDp * Z)); n > 0; n--) i = wordStart(s, i);
  return i;
}

export function Cursor() {
  const t = usePreview().theme, [at, setAt] = useState(SAMPLE.length), grab = useRef<{ x: number; from: number } | null>(null);
  const step = useSlide('space_cursor_step_dp', 1 / Z), speed = useSlide('space_cursor_top_speed', 1 / (2 * Z * step.shown));
  const ch = useSlide('backspace_char_step_dp', -1 / Z), wd = useSlide('backspace_word_step_dp', -1 / Z);
  const down = (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); grab.current = { x: e.clientX, from: at }; };
  const slide = (e: PointerEvent, to: (from: number, d: number) => number) => { if (grab.current) setAt(to(grab.current.from, toApp(e.clientX - grab.current.x))); };
  const stop = () => { grab.current = null; };
  const nudge = (d: number) => (e: React.KeyboardEvent) => { if (e.key === 'ArrowLeft') setAt(a => bound(a - d, SAMPLE.length)); if (e.key === 'ArrowRight') setAt(a => bound(a + d, SAMPLE.length)); };
  const stepPx = step.shown * Z, top = START + 2 * speed.shown * stepPx;
  return <div className="xo-scene xo-s-cursor">
    <div className="xo-sample">{SAMPLE}<span className="xo-caret" style={{ left: `calc(var(--wb-pad) + ${at}ch)` }} /></div>
    <div className="xo-cursorkeys">
      <div className="xo-spacewrap">
        <div className="xo-ruler">
          <div className="xo-ticks">{Array.from({ length: Math.min(40, 2 * speed.shown) }, (_, i) => <span key={i} className="xo-rtick" style={{ left: px(START + (i + 1) * stepPx) }} />)}</div>
          <Spot label="Space cursor step" at={[px(START + stepPx), '50%']} a={step} />
          <Spot label="Space cursor top speed" at={[near(top, 8), '50%']} a={speed} />
          <Pin at={[px(START + stepPx + 12), px(-34)]}><Readout f="space_cursor_step_dp" pre="step" /></Pin>
          <Pin at={[near(top + 12, 110), px(-34)]}><Readout f="space_cursor_top_speed" pre="top speed" /></Pin>
        </div>
        <button className="wb-key xo-spacebar" aria-label="Space bar. Slide along it to move the caret." style={look(t, STATES[1])} onPointerDown={down}
          onPointerMove={e => slide(e, (f, d) => forward(f, d, step.shown, SAMPLE.length))} onPointerUp={stop} onPointerCancel={stop} onKeyDown={nudge(1)}>space</button>
      </div>
      <div className="xo-backwrap">
        <div className="xo-ruler">
          <Spot label="Backspace character step" at={[px(-ch.shown * Z), '50%']} a={ch} />
          <Spot label="Backspace word step" at={[px(-wd.shown * Z), '50%']} a={wd} />
          <Pin at={[px(-ch.shown * Z + 12), px(-34)]}><Readout f="backspace_char_step_dp" pre="char" /></Pin>
          <Pin at={[px(-wd.shown * Z - 12), px(-72)]}><Readout f="backspace_word_step_dp" pre="word" /></Pin>
        </div>
        <button className="wb-key xo-backkey" aria-label="Backspace. Slide away from it to move the caret back." style={look(t, STATES[1])} onPointerDown={down}
          onPointerMove={e => slide(e, (f, d) => backward(SAMPLE, f, -d, ch.shown, wd.shown))} onPointerUp={stop} onPointerCancel={stop} onKeyDown={nudge(1)}>⌫</button>
      </div>
    </div>
    <p className="xo-help">Slide along the space bar or away from backspace. The caret in the sample line moves as it would on the phone.</p>
  </div>;
}
