// The glide trail and its detection rings over a sample swipe. Drag a lime dot to size the rings, the trail and the word preview.
import { usePreview } from '../../lib/preview';
import { Board, Extras, Pin, px, Spot, Readout, UNSURE, useSlide } from './kit';

export const FIELDS = ['gesture_trail_width_dp', 'gesture_trail_opacity', 'gesture_trail_duration_ms', 'gesture_start_radius', 'gesture_end_radius', 'gesture_near_radius', 'gesture_loop_radius',
  'gesture_word_preview_offset_x', 'gesture_word_preview_offset_y'];
const PATH: [number, number][] = [[282, 178], [492, 178], [413, 128], [177, 178], [151, 128]];
export const KW = 47, WORD = { w: 68, h: 28 }, BOARD = { left: 18, top: 100, width: 528, height: 206 };
const START = PATH[0], END = PATH[PATH.length - 1], MID = [452, 153];

// Where the word preview sits: its centre x, and its bottom y kept inside the frame.
export const wordAt = (ox: number, oy: number) => ({ x: END[0] + ox, y: Math.max(WORD.h, END[1] - oy) });
const EXTRAS = [['gesture_trail_opacity', 'Trail opacity'], ['gesture_trail_duration_ms', 'Trail duration (ms)'], ['gesture_near_radius', 'Near radius', UNSURE], ['gesture_loop_radius', 'Loop radius', UNSURE]] as const;

export function Glide() {
  const p = usePreview(), sr = useSlide('gesture_start_radius', 1 / KW, 'x', 0.5), er = useSlide('gesture_end_radius', -1 / KW, 'x', 0.6);
  const tw = useSlide('gesture_trail_width_dp', 2, 'y'), ox = useSlide('gesture_word_preview_offset_x', 1), oy = useSlide('gesture_word_preview_offset_y', -1, 'y');
  const w = wordAt(ox.shown, oy.shown), opacity = p.get('gesture_trail_opacity').value;
  return <>
    <div className="xo-scene xo-s-glide">
      <Board at={Object.fromEntries(Object.entries(BOARD).map(([k, v]) => [k, px(v)]))} />
      <svg className="xo-glidesvg" aria-hidden="true">
        <polyline className="xo-trail" points={PATH.join(' ')} strokeWidth={tw.shown} strokeOpacity={opacity} />
        <circle className="xo-ring" cx={START[0]} cy={START[1]} r={sr.shown * KW} />
        <circle className="xo-ring" cx={END[0]} cy={END[1]} r={er.shown * KW} />
        <line className="xo-stem" x1={END[0]} y1={END[1]} x2={w.x} y2={w.y} />
      </svg>
      <div className="xo-word" style={{ left: px(w.x - WORD.w / 2), top: px(w.y - WORD.h) }} />
      <Spot label={`Start radius. ${UNSURE}`} at={[px(START[0] + sr.shown * KW), px(START[1])]} a={sr} />
      <Spot label={`End radius. ${UNSURE}`} at={[px(END[0] - er.shown * KW), px(END[1])]} a={er} />
      <Spot label="Trail width" at={[px(MID[0]), px(MID[1] + tw.shown / 2)]} a={tw} />
      <Spot label="Word preview offset" at={[px(w.x + WORD.w / 2), px(w.y - WORD.h / 2)]} a={ox} b={oy} />
      <Pin at={[px(18), px(8)]}><Readout f="gesture_start_radius" pre="start" /><Readout f="gesture_end_radius" pre="end" /></Pin>
      <Pin at={[px(340), px(8)]}><Readout f="gesture_word_preview_offset_x" pre="preview x" /><Readout f="gesture_word_preview_offset_y" pre="preview y" /></Pin>
      <Pin at={[px(380), px(80)]}><Readout f="gesture_trail_width_dp" pre="trail" /></Pin>
    </div>
    <p className="xo-note">Shown with a sample swipe. Drag a ring's edge for its radius, the trail for its width, and the word label to place the preview.</p>
    <Extras items={EXTRAS} />
  </>;
}
