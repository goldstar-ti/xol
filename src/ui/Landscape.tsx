// The open layer at the landscape device width, shrunk to fit the card. Read-only, with the selection rings.
import { useLayoutEffect, useRef, useState } from 'react';
import { DEVICES, metrics } from '../lib/geom';
import { Keyboard } from './Keyboard';
import { Missing, useLayer } from './LayoutEditor';

const none = () => {};

export function Landscape() {
  const { s, layout, layer, theme } = useLayer(), box = useRef<HTMLDivElement>(null), [w, setW] = useState(0), doc = s.doc;
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const read = () => setW(el.clientWidth), ro = new ResizeObserver(read);
    read(); ro.observe(el);
    return () => ro.disconnect();
  }, [layout, layer]);
  if (!doc || !layout || !layer) return <Missing />;
  return <div ref={box} className="xo-landscape ng-scroll xo-fill" inert>
    {w > 0 && <Keyboard layer={layer} theme={theme} m={metrics(doc.settings, theme, DEVICES.landscape.W)} sel={s.sel} zoom={w / DEVICES.landscape.W} onSel={none} />}
  </div>;
}
