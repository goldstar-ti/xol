// How far a finger travels before a flick or a swipe counts. Pull a ring outwards to need a longer movement, then flick the key to test it.
import { usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { look, STATES } from './KeyStates';
import { Pin, px, Readout, Spot, useSlide } from './kit';

export const FIELDS = ['flick_distance_dp', 'gesture_one_finger_distance_dp', 'space_swipe_distance_dp', 'flick_reach_pct'];
export const Z = 1.6, DOT = 12;
// The radius in px of a ring for a distance in dp, and the distance a radius in px stands for.
export const ring = (dp: number) => dp * Z;
export const distance = (r: number) => r / Z;

export function Distances() {
  const p = usePreview(), t = p.theme, fl = useSlide('flick_distance_dp', 1 / Z), one = useSlide('gesture_one_finger_distance_dp', 1 / Z, 'd'), sp = useSlide('space_swipe_distance_dp', 1 / Z);
  const a = ring(fl.shown), b = ring(one.shown), c = ring(sp.shown), diag = b * Math.SQRT1_2;
  return <>
    <div className="xo-scene xo-s-distances">
      <div className="xo-dflick">
        <span className="wb-key xo-dflickkey" style={look(t, STATES[0])}>r</span>
        <span className="xo-dring xo-dring-near" style={{ width: px(a * 2), height: px(a * 2) }} />
        <span className="xo-dring xo-dring-far" style={{ width: px(b * 2), height: px(b * 2) }} />
        <Spot label="Flick distance" at={[px(a), px(0)]} a={fl} />
        <Spot label="One finger swipe distance" at={[px(diag), px(-diag)]} a={one} />
        <Pin at={[px(a + 12), px(-9)]}><Readout f="flick_distance_dp" pre="flick" /></Pin>
        <Pin at={[px(diag + 12), px(-diag - 28)]}><Readout f="gesture_one_finger_distance_dp" pre="one finger" /></Pin>
      </div>
      <div className="xo-spacekey wb-key" style={look(t, STATES[1])}>space
        <span className="xo-finger" style={{ left: px(DOT), width: px(DOT), height: px(DOT) }} />
        <span className="xo-swipe" style={{ left: px(DOT * 2), width: px(c) }} />
        <Spot label="Space swipe distance" at={[px(DOT * 2 + c), '50%']} a={sp} />
        <Pin at={[px(DOT * 2), px(-34)]}><Readout f="space_swipe_distance_dp" pre="space swipe" /></Pin>
      </div>
      <p className="xo-help">Pull a ring outwards to need a longer movement. Then flick the key to test it.</p>
    </div>
    <div className="xo-extras"><div className="xo-cf"><span data-tip="How far a stroke may travel and still be a flick, in percent of the key diagonal. Past it the stroke is a glide.">Flick reach</span><Field compact {...p.props('flick_reach_pct')} /></div></div>
  </>;
}
