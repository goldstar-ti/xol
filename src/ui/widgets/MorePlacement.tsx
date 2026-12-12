// The three extra frames of Keyboard placement: the gap between split halves, the AI button and the voice bar.
import { Board, inside, Phone, PHONE, Pin, px, Readout, Spot, useSlide } from './kit';

export const EXTRA = ['split_gap_percent', 'ai_button_x', 'ai_button_y', 'voice_bar_y_bias', 'voice_bar_dock_bias'];
const { w, h, pad } = PHONE, W = w - pad * 2, BTN = 20, BAR_W = 56, BAR_H = 14, HALF = [5, 4, 4, 2];
const pt = (x: number, y: number): [string, string] => [px(inside(x, w)), px(inside(y, h))];
const UNSURE = 'Not confirmed on the phone';

function Gap() {
  const g = useSlide('split_gap_percent', -200 / W), half = (W * (1 - g.shown / 100)) / 2, top = h - pad - 72;
  return <Phone title="Split gap" hint="gap between the halves">
    <Board at={{ left: px(pad), top: px(top), width: px(half), height: px(72) }} rows={HALF} />
    <Board at={{ left: px(w - pad - half), top: px(top), width: px(half), height: px(72) }} rows={HALF} />
    <Spot label="Split gap percent" at={pt(pad + half, top + 36)} a={g} />
    <Pin at={[px(pad + 6), px(top - 24)]}><Readout f="split_gap_percent" pre="gap" /></Pin>
  </Phone>;
}

function Ai() {
  const room = [W - BTN, h - 2 * pad - BTN - 72], x = useSlide('ai_button_x', 1 / room[0]), y = useSlide('ai_button_y', 1 / room[1], 'y');
  const at: [number, number] = [pad + x.shown * room[0] + BTN / 2, pad + y.shown * room[1] + BTN / 2];
  return <Phone title="AI button" hint="x and y, an older setting">
    <Board at={{ left: px(pad), top: px(h - pad - 72), width: px(W), height: px(72) }} />
    <span className="xo-fab" style={{ left: px(at[0] - BTN / 2), top: px(at[1] - BTN / 2), width: px(BTN), height: px(BTN) }} />
    <Spot label={`AI button position. ${UNSURE}.`} at={[px(at[0]), px(at[1])]} a={x} b={y} />
    <Pin at={[px(pad + 6), px(pad + 6)]}><Readout f="ai_button_x" pre="x" /> <Readout f="ai_button_y" pre="y" /></Pin>
  </Phone>;
}

function Voice() {
  const room = [W - BAR_W, 72 - BAR_H], dock = useSlide('voice_bar_dock_bias', 1 / room[0]), bias = useSlide('voice_bar_y_bias', 1 / room[1], 'y');
  const left = pad + dock.shown * room[0], top = h - pad - 72 + bias.shown * room[1];
  return <Phone title="Voice bar" hint="height bias and dock bias">
    <Board at={{ left: px(pad), top: px(h - pad - 72), width: px(W), height: px(72) }} />
    <span className="xo-voice" style={{ left: px(left), top: px(top), width: px(BAR_W), height: px(BAR_H) }} />
    <Spot label="Voice bar position" at={pt(left + BAR_W / 2, top + BAR_H / 2)} a={dock} b={bias} />
    <Pin at={[px(pad + 6), px(h - pad - 72 - 24)]}><Readout f="voice_bar_y_bias" pre="y" /> <Readout f="voice_bar_dock_bias" pre="dock" /></Pin>
  </Phone>;
}

export const MorePlacement = () => <div className="xo-frames"><Gap /><Ai /><Voice /></div>;
