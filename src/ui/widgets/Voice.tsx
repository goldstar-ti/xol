// A level meter with a threshold line, and the two voice timers. The laptop microphone is read only after you press the button, and stops when the card closes.
import { useEffect, useRef, useState } from 'react';
import { usePreview } from '../../lib/preview';
import { Handle } from '../wb';
import { Axis, Extras, Lane, Pin, px, Readout, Spot, Stage, UNSURE, useField, useSlide } from './kit';

export const FIELDS = ['voice_vad_threshold', 'voice_mic_gain_db', 'voice_hold_to_talk_ms', 'voice_silence_stop_ms', 'voice_vad_grace_ms', 'voice_end_after_silence_s'];
export const METER = { x: 60, y: 20, w: 480, h: 110, bars: 40 }, GAIN = { x: 28, y: 24, h: 100, min: -10, max: 20 };
const EXTRAS = [['voice_vad_grace_ms', 'Detection grace (ms)', UNSURE], ['voice_end_after_silence_s', 'End after silence (s)']] as const;
const DENIED = 'The microphone is blocked. Allow it for this site in your browser, then press Use laptop microphone again.';

// A bar's height from 0 to 1: the microphone's loudness (RMS, 0 to 1) raised by the gain in dB.
export const level = (rms: number, db: number) => Math.min(1, rms * 4 * 10 ** (db / 20));
export const loud = (bar: number, threshold: number) => bar > threshold;

function useMic(db: number) {
  const [state, setState] = useState<'off' | 'on' | 'blocked'>('off'), [bars, setBars] = useState<number[]>([]), stop = useRef(() => {}), gain = useRef(db);
  useEffect(() => { gain.current = db; }, [db]);
  const off = () => { stop.current(); stop.current = () => {}; setState('off'); setBars([]); };
  const on = async () => {
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true }), ctx = new AudioContext(), an = ctx.createAnalyser(), buf = new Float32Array(an.fftSize);
      ctx.createMediaStreamSource(media).connect(an);
      let raf = 0;
      const tick = () => { an.getFloatTimeDomainData(buf); const rms = Math.sqrt(buf.reduce((a, v) => a + v * v, 0) / buf.length); setBars(b => [...b.slice(1 - METER.bars), level(rms, gain.current)]); raf = requestAnimationFrame(tick); };
      tick();
      stop.current = () => { cancelAnimationFrame(raf); media.getTracks().forEach(t => t.stop()); void ctx.close(); };
      setState('on');
    } catch { setState('blocked'); }
  };
  useEffect(() => () => stop.current(), []);
  return { state, bars, toggle: () => state === 'on' ? off() : on() };
}

export function Voice() {
  const p = usePreview(), hold = useRef<HTMLDivElement>(null), quiet = useRef<HTMLDivElement>(null);
  const thr = useSlide('voice_vad_threshold', -1 / METER.h, 'y', 0.5), gain = useSlide('voice_mic_gain_db', -(GAIN.max - GAIN.min) / GAIN.h, 'y');
  const h = useField('voice_hold_to_talk_ms', hold), q = useField('voice_silence_stop_ms', quiet), mic = useMic(p.get('voice_mic_gain_db').value ?? 0);
  const line = METER.y + METER.h * (1 - thr.shown), fill = (gain.shown - GAIN.min) / (GAIN.max - GAIN.min) * GAIN.h;
  return <>
    <div className="xo-scene xo-s-voice">
      <div className="xo-meter" style={{ left: px(METER.x), top: px(METER.y), width: px(METER.w), height: px(METER.h) }}>
        {Array.from({ length: METER.bars }, (_, i) => { const v = mic.bars[i - METER.bars + mic.bars.length] ?? 0; return <span key={i} data-loud={loud(v, thr.shown)} style={{ height: px(Math.max(1, v * METER.h)) }} />; })}</div>
      <div className="xo-thr" style={{ left: px(METER.x), top: px(line), width: px(METER.w) }} />
      <div className="xo-vol" style={{ left: px(GAIN.x), top: px(GAIN.y), height: px(GAIN.h) }}><span style={{ height: px(fill) }} /></div>
      <Spot label={`Voice detection threshold. ${UNSURE}`} at={[px(METER.x + METER.w - 7), px(line)]} a={thr} />
      <Spot label="Microphone gain" at={[px(GAIN.x + 3), px(GAIN.y + GAIN.h - fill)]} a={gain} />
      <Pin at={[px(METER.x + METER.w - 140), px(METER.y + 4)]}><Readout f="voice_vad_threshold" pre="threshold" /></Pin>
      <Pin at={[px(12), px(GAIN.y + GAIN.h + 8)]}><Readout f="voice_mic_gain_db" pre="gain" /></Pin>
    </div>
    <Stage>
      <Axis />
      <Lane label="Hold to talk" track={hold} set={h.set} lit={false} at={h.shown} bar={[0, h.shown]} text={<Readout f="voice_hold_to_talk_ms" />}>
        <Handle label="Hold to talk" left={h.left} onDrag={h.drag} onEnd={h.end} /></Lane>
      <Lane label="Stop after silence" track={quiet} set={q.set} lit={false} at={q.shown} text={<Readout f="voice_silence_stop_ms" />}>
        <Handle label="Stop after silence" left={q.left} onDrag={q.drag} onEnd={q.end} /></Lane>
    </Stage>
    <div className="xo-test">
      <button className="wb-btn" aria-pressed={mic.state === 'on'} onClick={mic.toggle}>{mic.state === 'on' ? 'Stop laptop microphone' : 'Use laptop microphone'}</button>
      <span className="xo-test-hint">{mic.state === 'blocked' ? DENIED : 'Speak and the bars follow your voice. Bars above the line count as speech.'}</span>
    </div>
    <Extras items={EXTRAS} />
  </>;
}
