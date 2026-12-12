// The toolbar enlarged to twice its size. Drag a lime dot to size the strip, its tools, their corners and their icons.
import { usePreview } from '../../lib/preview';
import { Field } from '../Field';
import { Icon } from '../Icon';
import { look, STATES } from './KeyStates';
import { Pin, px, Readout, Spot, useSlide } from './kit';

export const FIELDS = ['toolbar_height', 'tool_circle_radius', 'toolbar_icon_size', 'toolbar_label_size', 'toolbar_tool_width', 'toolbar_tool_height', 'toolbar_padding_top', 'toolbar_padding_bottom'];
const EXTRA = [['toolbar_label_size', 'Label size'], ['toolbar_tool_height', 'Tool height'], ['toolbar_padding_bottom', 'Padding bottom']] as const;
const TOOLS = ['undo', 'redo', 'select-all', 'settings', 'duplicate', 'suggest'];

export const Z = 2, EDGE = 6, ARC = 1 - Math.SQRT1_2;
// Where a tool's drag handles sit, in px from the strip's top left corner, for the dp values shown.
export const tool = (width: number, height: number, icon: number, radius: number, top: number) =>
  ({ right: EDGE + width * Z, cx: EDGE + width * Z / 2, cy: top * Z + height * Z / 2, corner: [EDGE + radius * Z * ARC, top * Z + radius * Z * ARC], iconCorner: icon * Z / 2 });

export function Toolbar() {
  const p = usePreview(), t = p.theme, h = useSlide('toolbar_height', 1 / Z, 'y'), cr = useSlide('tool_circle_radius', 1 / (ARC * Z), 'y'), ic = useSlide('toolbar_icon_size', Math.SQRT2 / Z, 's');
  const tw = useSlide('toolbar_tool_width', 1 / Z), pt = useSlide('toolbar_padding_top', 1 / Z, 'y'), th = useSlide('toolbar_tool_height', 1 / Z, 'y');
  const g = tool(tw.shown, th.shown, ic.shown, cr.shown, pt.shown), H = h.shown * Z;
  return <>
    <div className="xo-scene xo-s-toolbar">
      <div className="xo-tbar">
        <div className="xo-tstrip" style={{ ...look(t, STATES[1]), height: px(H) }}>
          <div className="xo-ttools" style={{ left: px(EDGE), top: px(pt.shown * Z), gap: px(EDGE) }}>
            {TOOLS.map(n => <span key={n} className="xo-ttool" style={{ width: px(tw.shown * Z), height: px(th.shown * Z), borderRadius: px(cr.shown * Z) }}>
              <span style={{ width: px(ic.shown * Z), height: px(ic.shown * Z) }}><Icon id={`${n}-icon`} /></span></span>)}
          </div>
        </div>
        <div className="xo-tkeys">{Array.from({ length: 10 }, (_, i) => <span key={i} className="xo-pkkey" style={look(t, STATES[0])} />)}</div>
        <Spot label="Toolbar height" at={['94%', px(H)]} a={h} />
        <Spot label="Tool circle radius" at={[px(g.corner[0]), px(g.corner[1])]} a={cr} />
        <Spot label="Toolbar icon size" at={[px(g.cx + g.iconCorner), px(g.cy + g.iconCorner)]} a={ic} />
        <Spot label="Tool width" at={[px(g.right), px(g.cy)]} a={tw} />
        <Spot label="Toolbar padding top" at={['94%', px(pt.shown * Z)]} a={pt} />
        <Pin at={[px(EDGE), px(-38)]}><Readout f="tool_circle_radius" pre="circle radius" /><Readout f="toolbar_icon_size" pre="icon" /></Pin>
        <Pin at={['70%', px(-38)]}><Readout f="toolbar_padding_top" pre="padding" /><Readout f="toolbar_height" pre="height" /></Pin>
      </div>
    </div>
    <p className="xo-note">Shown at twice its size. Drag the lower edge for the height, a tool's corner for its radius, and its right edge for its width.</p>
    <div className="xo-extras">
      {EXTRA.map(([f, name]) => <div key={f} className="xo-cf"><span>{name}</span><Field compact {...p.props(f)} /></div>)}</div>
  </>;
}
