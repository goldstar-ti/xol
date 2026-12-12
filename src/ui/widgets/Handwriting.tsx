// Scribble on the pad to see the pen, then set how long it waits before committing. Drag the dot on the stroke to thicken or thin the pen.
import { useRef, useState, type PointerEvent } from 'react';
import { css } from '../../lib/colour';
import { toApp } from '../../lib/display';
import { usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { Handle } from '../wb';
import { Axis, Lane, Pin, px, Readout, Spot, Stage, useField, useSlide } from './kit';

export const FIELDS = ['handwriting_pen_width', 'handwriting_pen_color', 'handwriting_commit_delay'];
export const Z = 2, PAD = { x: 18, y: 16, w: 340, h: 170 };
const SAMPLE = 'M40 110 C90 40 130 150 190 80 S290 120 340 60', DOT = [190, 80];
const COLOUR = { k: 'handwriting_pen_color', t: 'colour', g: '', nullable: true } as const;

export function Handwriting() {
  const p = usePreview(), w = useSlide('handwriting_pen_width', 1, 'y'), c = p.get(COLOUR.k), track = useRef<HTMLDivElement>(null), commit = useField('handwriting_commit_delay', track);
  const [lines, setLines] = useState<string[]>([]), drawing = useRef(false), box = useRef<HTMLDivElement>(null);
  const at = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return `${Math.round(toApp(e.clientX - r.left) - box.current!.clientLeft)} ${Math.round(toApp(e.clientY - r.top) - box.current!.clientTop)}`; };
  const down = (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; setLines(l => [...l, `M${at(e)}`]); };
  const move = (e: PointerEvent) => { if (drawing.current) setLines(l => [...l.slice(0, -1), `${l[l.length - 1]} L${at(e)}`]); };
  const ink = css(c.from === 'yours' ? c.value : null, 'var(--wb-text)'), stop = () => { drawing.current = false; };
  return <>
    <div className="xo-scene xo-s-pen">
      <div ref={box} className="xo-sheet" data-draw style={{ left: px(PAD.x), top: px(PAD.y), width: px(PAD.w), height: px(PAD.h) }} onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}>
        <svg aria-hidden="true" className="xo-sheetsvg" stroke={ink} strokeWidth={w.shown * Z}>
          <path d={SAMPLE} />{lines.map((d, i) => <path key={i} d={d} />)}</svg>
      </div>
      <Spot label="Pen width" at={[px(PAD.x + DOT[0]), px(PAD.y + DOT[1] + w.shown * Z / 2)]} a={w} />
      <Pin at={[px(PAD.x + DOT[0] + 20), px(PAD.y + DOT[1] - 20)]}><Readout f="handwriting_pen_width" pre="pen width" /></Pin>
      <div className="xo-pencolour"><b>Pen colour</b><div className="xo-penrow"><Field compact f={COLOUR} value={c.from === 'yours' ? c.value : undefined} onChange={v => p.put(COLOUR.k, v)} /></div>
        <p className="xo-note">Scribble on the pad. Pull the dot on the sample stroke to thicken or thin the pen.</p></div>
    </div>
    <Stage>
      <Axis />
      <Lane label="Commits after" track={track} set={commit.set} lit={false} at={commit.shown} bar={[0, commit.shown]} text={<Readout f="handwriting_commit_delay" />}>
        <Handle label="Handwriting commit delay" left={commit.left} onDrag={commit.drag} onEnd={commit.end} /></Lane>
    </Stage>
  </>;
}
