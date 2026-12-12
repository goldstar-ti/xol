// How much taller than the keyboard each panel may grow. Pick a panel, then pull the top edge of the hatched band.
import { useState } from 'react';
import { Pin, px, Readout, Spot, useSlide } from './kit';

const PANELS = [['Clipboard', 'clipboard_panel_extra_height_dp'], ['Emoji', 'emoji_panel_extra_height_dp'], ['Handwriting', 'handwriting_panel_extra_height'],
  ['Over keys', 'panel_over_keys_extra_height_dp'], ['Full bleed', 'full_bleed_extra_height_dp']] as const;
export const FIELDS: string[] = PANELS.map(p => p[1]);

export const BAND = 120;
// Px per dp so a panel's largest extra height fills the band.
export const scaleOf = (max: number) => BAND / max;

function Band({ f }: { f: string }) {
  const z = scaleOf(f === 'clipboard_panel_extra_height_dp' ? 600 : 400), e = useSlide(f, -1 / z, 'y', 0), y = e.shown * z;
  return <div className="xo-pstack">
    <div className="xo-pband" style={{ height: px(Math.max(0, y)) }} />
    <div className="xo-keysbase"><span /><span /><span /><span /><span /><span /></div>
    <Spot label="Panel extra height" at={['50%', px(Math.max(0, -y))]} a={e} />
    <Pin at={[px(0), px(Math.max(0, -y) - 30)]}><Readout f={f} pre="extra height" /></Pin>
  </div>;
}

export function PanelHeights() {
  const [i, pick] = useState(0);
  return <div className="xo-scene xo-s-panels">
    <div className="xo-ptabs" role="tablist" aria-label="Panel">
      {PANELS.map(([name], n) => <button key={name} role="tab" aria-selected={n === i} className="xo-ptab" onClick={() => pick(n)}>{name}</button>)}</div>
    <Band key={PANELS[i][1]} f={PANELS[i][1]} />
    <p className="xo-help">The hatched band is the extra room the panel takes above the keyboard. Pull its top edge. Each panel has its own value.</p>
  </div>;
}
