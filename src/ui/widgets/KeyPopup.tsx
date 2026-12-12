// The preview bubble above a pressed key. Drag a lime dot to move, stretch or round it, and set how long it stays up.
import { useRef } from 'react';
import { usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { Handle } from '../wb';
import { look, STATES } from './KeyStates';
import { Axis, Lane, Pin, px, Readout, Spot, Stage, useField, useSlide } from './kit';

export const FIELDS = ['key_popup_offset_x', 'key_popup_offset_y', 'key_popup_height', 'key_popup_floating_height', 'key_popup_preview_width_scale', 'key_popup_radius',
  'key_popup_preview_radius', 'popup_font_scale', 'key_popup_min_duration', 'key_popup_max_duration'];
const EXTRA = [['key_popup_floating_height', 'Floating height'], ['key_popup_preview_radius', 'Preview radius'], ['popup_font_scale', 'Font scale']] as const;

export const Z = 0.7, KEY_W = 88, PAD = 16, ARC = 1 - Math.SQRT1_2;
// The bubble's size in px: the key width times the scale plus a little, and the dp height.
export const bubble = (scale: number, height: number) => ({ w: KEY_W * scale + PAD, h: height * Z });

function Shown() {
  const track = useRef<HTMLDivElement>(null), a = useField('key_popup_min_duration', track, { hi: () => b.shown }), b = useField('key_popup_max_duration', track, { lo: () => a.shown });
  return <Stage><Axis />
    <Lane label="Popup shown" track={track} set={a.set || b.set} lit={false} at={b.shown} bar={[a.shown, b.shown]}
      text={<><Readout f="key_popup_min_duration" /> to <Readout f="key_popup_max_duration" /></>}>
      <Handle label="Popup minimum duration" left={a.left} onDrag={a.drag} onEnd={a.end} /><Handle label="Popup maximum duration" left={b.left} onDrag={b.drag} onEnd={b.end} />
    </Lane></Stage>;
}

export function KeyPopup() {
  const p = usePreview(), t = p.theme, ox = useSlide('key_popup_offset_x', 1 / Z), oy = useSlide('key_popup_offset_y', -1 / Z, 'y'), gap = useSlide('key_popup_offset_y', -1 / Z, 'y');
  const ht = useSlide('key_popup_height', -1 / Z, 'y'), sc = useSlide('key_popup_preview_width_scale', 2 / KEY_W), rad = useSlide('key_popup_radius', -1 / (ARC * Z * Math.SQRT2), 'd');
  const b = bubble(sc.shown, ht.shown), x = ox.shown * Z, g = oy.shown * Z, mid = -(g + b.h / 2), top = -(g + b.h), r = rad.shown * Z;
  return <>
    <div className="xo-scene xo-s-popup">
      <div className="xo-poprow">
        {['e', 'r', 't', 'y'].map(k => k === 'r' ? <span key={k} className="xo-pressed"><span className="wb-key xo-bigkey" style={look(t, STATES[3])}>{k}</span>
          <span className="xo-anchor">
            <span className="xo-bubble" style={{ ...look(t, STATES[4]), width: px(b.w), height: px(b.h), left: px(x - b.w / 2), bottom: px(g), borderRadius: px(r) }}>{k}</span>
            <Spot label="Popup offset" at={[px(x - b.w / 2), px(mid)]} a={ox} b={oy} />
            <Spot label="Popup height" at={[px(x), px(top)]} a={ht} />
            <Spot label="Popup width scale" at={[px(x + b.w / 2), px(mid)]} a={sc} />
            <Spot label="Popup corner radius" at={[px(x + b.w / 2 - r * ARC), px(top + r * ARC)]} a={rad} />
            <Spot label="Popup gap above the key" at={[px(x), px(-g)]} a={gap} />
            <Pin at={[px(x + b.w / 2 + 16), px(top)]}>
              <Readout f="key_popup_height" pre="height" /><Readout f="key_popup_preview_width_scale" pre="width" />
              <Readout f="key_popup_offset_x" pre="offset" /><Readout f="key_popup_offset_y" pre="gap" /><Readout f="key_popup_radius" pre="radius" /></Pin>
          </span></span>
          : <span key={k} className="wb-key xo-bigkey" style={look(t, STATES[0])}>{k}</span>)}
      </div>
    </div>
    <Shown />
    <div className="xo-extras">
      {EXTRA.map(([f, name]) => <div key={f} className="xo-cf"><span>{name}</span><Field compact {...p.props(f)} /></div>)}</div>
  </>;
}
