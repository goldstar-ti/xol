// The floating button, its pill and its menu. Drag a lime dot to size or fade the button, stretch the pill, or space the menu.
import { usePreview } from '../../lib/preview';
import { Pin, px, Readout, Spot, useSlide } from './kit';

export const FIELDS = ['floating_button_size', 'floating_button_corner_roundness', 'floating_button_opacity', 'floating_button_idle_opacity',
  'floating_button_pill_length', 'floating_button_pill_thickness', 'floating_button_menu_item_size', 'floating_button_menu_gap'];
export const Z = 1.2, PILL_T = 2.5, ARMS = [180, 225, 270], CAPS: [string, number][] = [['Button', 28], ['Pill', 220], ['Menu', 400]];
const BTN = [40, 52], IDLE = [40, 150], PILL = [240, 84], ANCHOR = [519, 191], CORNER = Math.SQRT1_2;

// Distance from the menu button's centre to the centre of an item, for the dp values shown.
export const reach = (size: number, item: number, gap: number) => (size + item) * Z / 2 + gap * Z;
export const around = (angle: number, d: number): [number, number] => [ANCHOR[0] + d * Math.cos(angle * Math.PI / 180), ANCHOR[1] + d * Math.sin(angle * Math.PI / 180)];

const Disc = ({ x, y, d, o }: { x: number; y: number; d: number; o?: number }) => <div className="xo-pw-btn" style={{ left: px(x), top: px(y), width: px(d), height: px(d), opacity: o }} />;
const pt = (x: number, y: number): [string, string] => [px(x), px(y)];

export function FloatingButton() {
  const p = usePreview(), sz = useSlide('floating_button_size', 1 / Z), B = sz.shown * Z, o = p.get('floating_button_opacity').value;
  const rd = useSlide('floating_button_corner_roundness', 1, 'd', 0), idle = useSlide('floating_button_idle_opacity', -1 / B, 'y');
  const len = useSlide('floating_button_pill_length', 1 / Z, 'y'), th = useSlide('floating_button_pill_thickness', 1 / (2 * PILL_T)), L = len.shown * Z, T = th.shown * PILL_T;
  const item = useSlide('floating_button_menu_item_size', -1 / Z), gap = useSlide('floating_button_menu_gap', -1 / Z, 's'), I = item.shown * Z, D = reach(sz.shown, item.shown, gap.shown);
  return <div className="xo-scene xo-s-pw-fb">
    <div className="xo-pw-ground" data-raise />
    {CAPS.map(([t, x]) => <span key={t} className="xo-pw-cap" style={{ left: px(x) }}>{t}</span>)}
    <Disc x={BTN[0]} y={BTN[1]} d={B} o={o} />
    <Spot label="Button size" at={pt(BTN[0] + B, BTN[1] + B / 2)} a={sz} />
    <Spot label="Corner roundness" at={pt(BTN[0] + B / 2 * (1 + CORNER), BTN[1] + B / 2 * (1 - CORNER))} a={rd} />
    <Pin at={pt(BTN[0] + B + 12, BTN[1] + B / 2 - 8)}><Readout f="floating_button_size" pre="size" /><Readout f="floating_button_opacity" pre="opacity" /></Pin>
    <Pin at={pt(BTN[0] + B + 12, BTN[1] - 8)}><span data-tip="A circle has no corners to round."><Readout f="floating_button_corner_roundness" pre="roundness" /></span></Pin>
    <Disc x={IDLE[0]} y={IDLE[1]} d={B} o={idle.shown} />
    <Spot label="Idle opacity" at={pt(IDLE[0] + B / 2, IDLE[1] + B * (1 - idle.shown))} a={idle} />
    <Pin at={pt(IDLE[0] + B + 12, IDLE[1] + B / 2 - 8)}><Readout f="floating_button_idle_opacity" pre="idle" /></Pin>
    <div className="xo-pw-btn xo-pw-pill" style={{ left: px(PILL[0] - T / 2), top: px(PILL[1]), width: px(T), height: px(L) }} />
    <Spot label="Pill length" at={pt(PILL[0], PILL[1] + L)} a={len} />
    <Spot label="Pill thickness" at={pt(PILL[0] + T / 2, PILL[1] + L / 2)} a={th} />
    <Pin at={pt(PILL[0] + T / 2 + 20, PILL[1] + L - 9)}><Readout f="floating_button_pill_length" pre="length" /></Pin>
    <Pin at={pt(PILL[0] + T / 2 + 20, PILL[1] + L / 2 - 9)}><Readout f="floating_button_pill_thickness" pre="thickness" /></Pin>
    <Disc x={ANCHOR[0] - B / 2} y={ANCHOR[1] - B / 2} d={B} o={o} />
    {ARMS.map(a => { const [x, y] = around(a, D); return <Disc key={a} x={x - I / 2} y={y - I / 2} d={I} o={o} />; })}
    <Spot label="Menu gap" at={pt(...around(ARMS[1], D + I / 2))} a={gap} />
    <Spot label="Menu item size" at={pt(...around(ARMS[0], D + I / 2))} a={item} />
    <Pin at={pt(396, 228)}><Readout f="floating_button_menu_item_size" pre="item" /><Readout f="floating_button_menu_gap" pre="gap" /></Pin>
  </div>;
}
