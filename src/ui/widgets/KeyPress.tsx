// The burst that leaves a key when you press it. Drag a lime dot to shape it, then press the key or Replay to see the burst drawn from the current values.
import { useRef, useState, type CSSProperties } from 'react';
import { css } from '../../lib/colour';
import { usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { Handle } from '../wb';
import { look, STATES } from './KeyStates';
import { Lane, px, Readout, UNSURE, useField } from './kit';
import { along, burst, hexColour, type Path } from './looks';
import { Dot, Tag, useAmount } from './lookkit';

const P = 'theme.keyEffect', F = { effect: P, colour: `${P}Color`, ms: `${P}DurationMs` };
const KEY = { x: 298, y: 178 };

type Row = { n: string; label: string; tag: string; path: Path; left?: boolean; lim?: { min: number; max: number }; note?: string; box?: Path['a'] };
const ROWS: Row[] = [
  { n: 'Spread', label: 'Effect spread', tag: 'spread', path: { dir: 'x', a: [330, 40], b: [430, 40] } },
  { n: 'Speed', label: 'Effect speed', tag: 'speed', path: { dir: 'y', a: [298, 170], b: [298, 60] }, left: true },
  { n: 'Gravity', label: 'Effect gravity', tag: 'gravity', path: { dir: 'y', a: [500, 50], b: [500, 200] }, left: true },
  { n: 'Size', label: 'Particle size', tag: 'size', path: { dir: 'd', a: [66, 100], b: [128, 38] }, box: [56, 110] },
  { n: 'Intensity', label: 'Effect intensity', tag: 'intensity', path: { dir: 'y', a: [358, 228], b: [358, 128] }, lim: { min: 0.2, max: 3 }, note: UNSURE },
];

// The names the phone reads (docs/SCHEMA.md, keyEffect and keyEffectColor). EMOJI and CUSTOM_IMAGE need fields this card does not edit, and CUSTOM needs a colour whose stored form is not recorded, so none of the three is offered.
const EFFECTS = ['STARS', 'HEARTS', 'SPARKLE', 'CONFETTI'], COLOURS = ['NATURAL', 'KEY_TEXT', 'ACCENT', 'GESTURE_TRAIL', 'RANDOM'];
const words = (n: string) => n.charAt(0) + n.slice(1).toLowerCase().replace(/_/g, ' ');

export const FIELDS = [F.effect, ...ROWS.map(r => `${P}${r.n}`), F.ms, F.colour];

function Knob({ r }: { r: Row }) {
  const f = `${P}${r.n}`, a = useAmount(f, r.path, r.lim), [x, y] = along(r.path, a.shown, a.min, a.max);
  return <>
    {r.box && <span className="xo-stepbox" style={{ left: px(r.box[0]), top: px(y), width: px(x - r.box[0]), height: px(r.box[1] - y) }} />}
    <Dot label={r.label} note={r.note} at={[px(x), px(y)]} a={a} />
    <Tag at={[x, y]} left={r.left}><Readout f={f} pre={r.tag} /></Tag>
  </>;
}

function Names({ f, name, names }: { f: string; name: string; names: string[] }) {
  const p = usePreview(), r = p.get(f), now = r.from === 'yours' ? String(r.value) : undefined, all = now && !names.includes(now) ? [...names, now] : names;
  return <Field compact name={name} f={{ k: f, t: 'enum', g: '', nullable: true, opts: all }} pairs={all.map(n => [n, words(n)] as const)} value={now} onChange={v => p.put(f, v)} />;
}

export function KeyPress() {
  const p = usePreview(), t = p.theme, track = useRef<HTMLDivElement>(null), [run, setRun] = useState(0), dur = useField(F.ms, track);
  const v = (n: string): number => p.get(`${P}${n}`).value, colour = hexColour(p.get(F.colour).value), effect = p.get(F.effect).value;
  const parts = burst({ spread: v('Spread'), speed: v('Speed'), gravity: v('Gravity'), size: v('Size'), intensity: v('Intensity') });
  return <div className="xo-tw xo-s-kp">
    <div className="xo-kp-board" style={{ background: css(t?.boardBackground, 'var(--wb-hud)') }}>
      <button className="wb-key xo-kp-key" aria-label="Press the key to replay the effect" style={look(t, STATES[3])} onClick={() => setRun(n => n + 1)}>r</button>
      <p className="xo-kp-cap">{effect ? 'The burst shows your values.' : 'No effect is set. Choose one below to turn it on; the burst shows how your values would shape it.'}</p>
      <span key={run} className="xo-kp-burst" style={{ left: px(KEY.x), top: px(KEY.y), '--kp-ms': `${dur.shown}ms`, '--kp-c': colour } as CSSProperties}>
        {parts.map((q, i) => <i key={i} className="xo-kp-p" style={{ '--bx': px(q.x), '--by': px(q.y), '--bg': px(q.g), '--bs': px(q.s) } as CSSProperties} />)}</span>
      {ROWS.map(r => <Knob key={r.n} r={r} />)}
    </div>
    <div className="xo-kp-lane"><Lane label="Lasts" track={track} set={dur.set} lit={false} at={dur.shown} bar={[0, dur.shown]} text={<Readout f={F.ms} />}>
      <Handle label="Effect duration" left={dur.left} onDrag={dur.drag} onEnd={dur.end} /></Lane></div>
    <div className="xo-kp-foot">
      <label>Effect<Names f={F.effect} name="Effect name" names={EFFECTS} /></label>
      <label>Colour<Names f={F.colour} name="Effect colour" names={COLOURS} /></label>
      <button className="wb-btn" onClick={() => setRun(n => n + 1)}>Replay</button>
    </div>
  </div>;
}
