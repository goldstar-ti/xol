// A sample suggestion strip. Drag a chip's edge for its padding, the text corner for its size, and the long chip for the smallest text.
import { usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { Handle } from '../wb';
import { Pin, px, Readout, Spot, UNSURE, useSlide } from './kit';

export const FIELDS = ['suggestion_chip_padding', 'suggestion_text_scale', 'suggestion_smallest_text', 'suggestion_narrowest_letters', 'suggestion_primary_color', 'suggestion_new_word_color'];
export const ZP = 2.3, BASE = 16, LONG = { text: 'internationalisation', w: 132 }, SMALLEST = 0.7, EM = 0.48;
const COLOURS = [{ k: 'suggestion_primary_color', t: 'colour', g: '', nullable: true, label: 'Primary word' }, { k: 'suggestion_new_word_color', t: 'colour', g: '', nullable: true, label: 'New word' }] as const;

// The font size in px of the long chip: it shrinks to fit, but never below the smallest size you allow nor above the text size.
export const longFont = (scale: number, smallest: number, pad: number) => Math.max(BASE * smallest, Math.min(BASE * scale, (LONG.w - 2 * pad * ZP) / (LONG.text.length * EM)));

export function SuggestionBar() {
  const p = usePreview(), pd = useSlide('suggestion_chip_padding', 1 / ZP), sc = useSlide('suggestion_text_scale', 1 / BASE, 'd'), sm = useSlide('suggestion_smallest_text', -1 / 60, 'y', SMALLEST);
  const pad = pd.shown * ZP, fs = px(BASE * sc.shown), chip = { padding: `0 ${px(pad)}`, fontSize: fs };
  return <div className="xo-scene xo-s-pw-sg">
    <div className="xo-pw-ground" />
    <div className="xo-pw-strip" />
    <div className="xo-pw-chips">
      <span className="xo-pw-chip" style={chip}>help</span>
      <span className="xo-pw-chip" data-on style={chip}>
        <span className="xo-pw-pad" style={{ width: px(pad) }} />
        <span className="xo-pw-word">hello<Spot label="Suggestion text scale" at={['100%', '0%']} a={sc} /></span>
        <Spot label="Suggestion chip padding" at={[px(pad), '50%']} a={pd} />
      </span>
      <span className="xo-pw-chip" style={chip}>held</span>
      <span className="xo-pw-chip" style={{ ...chip, width: px(LONG.w), fontSize: px(longFont(sc.shown, sm.shown, pd.shown)) }}>
        <span className="xo-pw-clip">{LONG.text}</span>
        <span className="xo-spot" style={{ left: '0%', top: '50%' }}><Handle label="Smallest suggestion text" note={UNSURE} onDrag={sm.drag} onEnd={sm.end} /></span>
      </span>
    </div>
    <Pin at={[px(134), px(30)]}><Readout f="suggestion_chip_padding" pre="padding" /></Pin>
    <Pin at={[px(242), px(30)]}><Readout f="suggestion_text_scale" pre="text" /></Pin>
    <Pin at={[px(440), px(114)]}><span data-tip={UNSURE}><Readout f="suggestion_smallest_text" pre="smallest text" /></span></Pin>
    <Pin at={[px(18), px(114)]}><span data-tip={UNSURE}><Readout f="suggestion_narrowest_letters" pre="narrowest letters" /></span></Pin>
    <div className="xo-pw-colours">
      {COLOURS.map(({ label, ...f }) => { const c = p.get(f.k); return <label key={f.k}><b>{label}</b>
        <Field compact f={f} value={c.from === 'yours' ? c.value : undefined} onChange={v => p.put(f.k, v)} /></label>; })}</div>
    <p className="xo-note xo-pw-notes">Pull a chip edge for padding and the text corner for size.<br />Long words shrink down to the smallest size you allow.</p>
  </div>;
}
