import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDisplay, withStage } from '../../lib/display';
import { fieldOf, read, write } from '../../lib/preview';
import { ADVICE } from '../../lib/advice';
import { useStore } from '../../lib/store';
import type { Step } from '../../lib/wizard';
import { Field } from '../Field';
import { REGISTRY } from '../registry';
import { atOf } from './Presets';

export function FieldsStage({ step }: { step: Step }) {
  const s = useStore(), at = atOf(s.doc!, s.themeId);
  return <div className="xo-wiz-fields">{step.fields.map(f =>
    <Field key={f} f={fieldOf(f)} value={read(s.doc!, f, at).value} onChange={v => s.edit(d => write(d, f, v, atOf(d, s.themeId)))} row />)}</div>;
}

const ENDS = ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'];
// Holds the stage factor while a pointer is down on the card; any end event, or the returned function, puts it back to 1.
export function holdStage(k: number, set: (k: number) => void = withStage) {
  set(k);
  const end = () => { set(1); for (const t of ENDS) removeEventListener(t, end, true); };
  for (const t of ENDS) addEventListener(t, end, true);
  return end;
}

// The card's own drawn editor at its default size, scaled to fit the stage's width and a height budget (never cut; at most 2.5 times for a visual card, which has an advice line, and never larger than its default for a form), centred. Its edits are the canvas card's edits.
export function CardStage({ step }: { step: Step }) {
  const zoom = useDisplay(d => d.zoom), e = REGISTRY.find(x => x.id === step.card), frame = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = frame.current; if (!el) return;
    const measure = () => setW(el.clientWidth), ro = new ResizeObserver(measure);
    measure(); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const k = e && w > 0 ? Math.min(w / e.w, innerHeight * 0.6 / zoom / e.h, ADVICE[e.id] ? 2.5 : 1) : 1;
  const release = useRef<() => void>(undefined);
  useEffect(() => () => release.current?.(), []);
  const hold = () => { release.current?.(); release.current = holdStage(k); };
  if (!e) return <FieldsStage step={step} />;
  return <>
    <div ref={frame} className="xo-wiz-cardstage" style={{ height: e.h * k }} onPointerDownCapture={hold}>
      <div className="xo-wiz-cardfit" style={{ width: e.w * k, height: e.h * k }}>
        <div className="xo-widget-body xo-wiz-cardbody" style={{ width: e.w, height: e.h, transform: `scale(${k})` }}>{e.render()}</div></div></div>
    {step.fields.length > 0 && <section className="xo-wiz-fields" aria-label="Or set them by number"><h4>Or set them by number</h4><FieldsStage step={step} /></section>}
  </>;
}
