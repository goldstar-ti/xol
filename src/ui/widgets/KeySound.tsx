// Click the key to hear a generated click at your volume and pitch spread, and see the shape of the haptic pulse. Drag a lime dot to tune either.
import { useRef } from 'react';
import { usePreview } from '../../lib/preview';
import { look, STATES } from './KeyStates';
import { Pin, px, Readout, Spot, useSlide } from './kit';

export const FIELDS = ['key_sound_volume', 'key_sound_pitch_variation', 'haptic_strength', 'haptic_amplitude'];
const VOL = { y: 44, h: 76 }, BARS = [-1, 0.5, -0.5, 1, -1, 0.5, 0], PITCH = { x: 18, y: 152, base: 20, swing: 16 }, PULSE = { x: 316, base: 150, w: 216, h: 90, ms: 60, top: 60 };
const MAX_VAR = 0.2, MAX_VOL = 2, MAX_AMP = 255, BASE_HZ = 1800;

// The pitch and loudness of one click: the pitch drifts up to `spread` either way, `roll` runs from 0 to 1.
export const clickOf = (volume: number, spread: number, roll: number) => ({ hz: BASE_HZ * (1 + (roll * 2 - 1) * spread), gain: Math.min(1, volume / MAX_VOL) * 0.5 });
// The pulse as a rectangle on the graph, in px from its lower left corner.
export const pulse = (ms: number, amp: number) => ({ w: ms / PULSE.ms * PULSE.w, h: amp / MAX_AMP * PULSE.h });

function useClick() {
  const ctx = useRef<AudioContext | null>(null);
  return (volume: number, spread: number) => {
    const Ctor = window.AudioContext;
    if (!Ctor) return;
    const c = ctx.current ??= new Ctor(), { hz, gain } = clickOf(volume, spread, Math.random()), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'square'; o.frequency.value = hz;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.05);
  };
}

export function KeySound() {
  const t = usePreview().theme, click = useClick();
  const vol = useSlide('key_sound_volume', -MAX_VOL / VOL.h, 'y'), pit = useSlide('key_sound_pitch_variation', -MAX_VAR / 14, 'y'), len = useSlide('haptic_strength', PULSE.ms / PULSE.w), amp = useSlide('haptic_amplitude', -MAX_AMP / PULSE.h, 'y');
  const pl = pulse(len.shown, amp.shown), fill = vol.shown / MAX_VOL * VOL.h;
  return <div className="xo-scene xo-s-sound">
    <b className="xo-ftitle xo-ftitle-a">Key sound</b>
    <button className="wb-key xo-soundkey" aria-label="Play the key sound" style={look(t, STATES[0])} onClick={() => click(vol.shown, pit.shown)}>a</button>
    <div className="xo-vol xo-vol-key" style={{ top: px(VOL.y), height: px(VOL.h) }}><span style={{ height: px(fill) }} /></div>
    <div className="xo-bars" style={{ left: px(PITCH.x), top: px(PITCH.y) }}>{BARS.map((j, i) => <span key={i} style={{ height: px(PITCH.base + j * pit.shown / MAX_VAR * PITCH.swing) }} />)}</div>
    <Spot label="Key sound volume" at={[px(131), px(VOL.y + VOL.h - fill)]} a={vol} />
    <Spot label="Pitch variation" at={[px(147), px(PITCH.y + 20 - pit.shown / MAX_VAR * 14)]} a={pit} />
    <Pin at={[px(142), px(VOL.y + 20)]}><Readout f="key_sound_volume" pre="volume" /></Pin>
    <Pin at={[px(166), px(PITCH.y + 4)]}><Readout f="key_sound_pitch_variation" pre="pitch variation" /></Pin>
    <p className="xo-fnote xo-fnote-a">Click the key to hear it. Pull the dot to let each press vary in pitch.</p>
    <i className="xo-divider" />
    <b className="xo-ftitle xo-ftitle-b">Haptic pulse</b>
    <div className="xo-axisline" style={{ top: px(PULSE.base) }} />
    <div className="xo-pulse" style={{ left: px(PULSE.x), top: px(PULSE.base - pl.h), width: px(pl.w), height: px(pl.h) }} />
    <Spot label="Haptic length" at={[px(PULSE.x + pl.w), px(PULSE.base - pl.h / 2)]} a={len} />
    <Spot label="Haptic amplitude" at={[px(PULSE.x + pl.w / 2), px(PULSE.base - pl.h)]} a={amp} />
    <Pin at={[px(400), px(34)]}><Readout f="haptic_strength" pre="length" /><Readout f="haptic_amplitude" pre="amplitude" /></Pin>
    <span className="wb-note xo-end0">0</span><span className="wb-note xo-end1">{PULSE.ms} ms</span>
    <p className="xo-fnote xo-fnote-b">Width is how long the buzz lasts, height is how strong. It cannot be felt on a laptop.</p>
  </div>;
}
