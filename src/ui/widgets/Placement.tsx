// Where the keyboard sits on the phone, one frame per mode. Drag a lime dot to move or size it; the extra frames sit behind "More frames".
import { useState } from 'react';
import { EXTRA, MorePlacement } from './MorePlacement';
import { Board, inside, Phone, PHONE, Pin, px, Readout, Spot, useSlide } from './kit';

export const FIELDS = ['keyboard_width_percent', 'bottom_padding', 'summon_button_x', 'summon_button_y', 'floating_x', 'floating_y', 'floating_width', 'floating_height_scale',
  ...['left', 'right'].flatMap(s => ['x', 'y', 'width'].map(f => `split_${s}_${f}`)), ...EXTRA];

const { w, h, pad } = PHONE, W = w - pad * 2, H = h - pad * 2, DP = W / 360, KH = 90, BTN = 20, FLOAT = [102 / 320, 62], HALF = [60, 72];
const pt = (x: number, y: number): [string, string] => [px(inside(x, w)), px(inside(y, h))];
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// The floating board's box from its fractions, width in dp and height scale, kept inside the screen.
export const floating = (fx: number, fy: number, dp: number, scale: number) => {
  const bw = Math.min(W, dp * FLOAT[0]), bh = Math.min(H, scale * FLOAT[1]);
  return { w: bw, h: bh, left: clamp(pad + fx * W - bw / 2, pad, w - pad - bw), top: clamp(pad + fy * H - bh / 2, pad, h - pad - bh) };
};

function Docked() {
  const wd = useSlide('keyboard_width_percent', 200 / W), bp = useSlide('bottom_padding', -1 / DP, 'y', 0);
  const bw = W * wd.shown / 100, left = pad + (W - bw) / 2, bottom = h - pad - bp.shown * DP, top = bottom - KH, roomY = Math.max(1, top - 2 * pad - BTN);
  const sx = useSlide('summon_button_x', 1 / (W - BTN)), sy = useSlide('summon_button_y', 1 / roomY, 'y');
  const at: [number, number] = [pad + sx.shown * (W - BTN) + BTN / 2, pad + sy.shown * roomY + BTN / 2];
  return <Phone title="Docked" hint="width, bottom padding, summon button">
    <Board at={{ left: px(left), top: px(top), width: px(bw), height: px(KH) }} />
    <span className="xo-fab" style={{ left: px(at[0] - BTN / 2), top: px(at[1] - BTN / 2), width: px(BTN), height: px(BTN) }} />
    <Spot label="Summon button position" at={[px(at[0]), px(at[1])]} a={sx} b={sy} />
    <Spot label="Keyboard width percent" at={pt(left + bw, top + KH / 2)} a={wd} />
    <Spot label="Bottom padding" at={pt(left + bw / 2, bottom)} a={bp} />
    <Pin at={[px(pad + 6), px(top - 44)]}><Readout f="keyboard_width_percent" pre="width" /><Readout f="bottom_padding" pre="padding" /></Pin>
    <Pin at={[px(pad + 6), px(pad + 6)]}><Readout f="summon_button_x" pre="x" /><Readout f="summon_button_y" pre="y" /></Pin>
  </Phone>;
}

function Floating() {
  const x = useSlide('floating_x', 1 / W), y = useSlide('floating_y', 1 / H, 'y'), dp = useSlide('floating_width', 2 / FLOAT[0]), sc = useSlide('floating_height_scale', 2 / FLOAT[1], 'y');
  const b = floating(x.shown, y.shown, dp.shown, sc.shown), mid = b.top + b.h / 2;
  return <Phone title="Floating" hint="x, y, width, height scale">
    <Board at={{ left: px(b.left), top: px(b.top), width: px(b.w), height: px(b.h) }} rows={[8, 7, 5, 3]} />
    <Spot label="Floating position" at={pt(b.left + b.w / 2, mid)} a={x} b={y} />
    <Spot label="Floating width" at={pt(b.left + b.w, mid)} a={dp} />
    <Spot label="Floating height scale" at={pt(b.left + b.w / 2, b.top + b.h)} a={sc} />
    <Pin at={[px(pad + 6), px(pad + 6)]}><Readout f="floating_x" pre="x" /><Readout f="floating_y" pre="y" /></Pin>
    <Pin at={[px(pad + 6), px(pad + 44)]}><Readout f="floating_width" pre="width" /><Readout f="floating_height_scale" pre="height" /></Pin>
  </Phone>;
}

function Half({ side, row }: { side: 'left' | 'right'; row: number }) {
  const name = (f: string) => `split_${side}_${f}`, flip = side === 'right' ? -1 : 1;
  const dp = useSlide(name('width'), flip * 100 / HALF[0], 'x', 100), bw = HALF[0] * dp.shown / 100, free = W - bw, rest = side === 'left' ? 0 : 1;
  const x = useSlide(name('x'), 1 / free, 'x', rest), y = useSlide(name('y'), 1 / (H - HALF[1]), 'y', 1);
  const left = pad + x.shown * free, top = pad + y.shown * (H - HALF[1]);
  return <>
    <Board at={{ left: px(left), top: px(top), width: px(bw), height: px(HALF[1]) }} rows={[5, 4, 4, 2]} />
    <Spot label={`${side === 'left' ? 'Left' : 'Right'} half position`} at={[px(left + bw / 2), px(top + HALF[1] / 2)]} a={x} b={y} />
    <Spot label={`${side === 'left' ? 'Left' : 'Right'} half width`} at={[px(side === 'left' ? left + bw : left), px(top + HALF[1] / 2)]} a={dp} />
    <Pin at={[px(pad + 6), px(pad + 6 + row * 56)]}><Readout f={name('x')} pre={`${side} x`} /><Readout f={name('y')} pre="y" /><Readout f={name('width')} pre="width" /></Pin>
  </>;
}

export function Placement() {
  const [more, setMore] = useState(false);
  return <div className="xo-placement">
    <div className="xo-frames"><Docked /><Floating /><Phone title="Split" hint="x, y and width of each half"><Half side="left" row={0} /><Half side="right" row={1} /></Phone></div>
    {more && <MorePlacement />}
    <label className="xo-more"><input className="wb-toggle" type="checkbox" checked={more} onChange={e => setMore(e.target.checked)} />More frames</label>
  </div>;
}
