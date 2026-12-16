// The quick label, and the box both help layers sit in: measured once drawn, then placed beside the anchor by place(). Positions are in the app's own px (toApp).
import { useLayoutEffect, useRef, useState, type HTMLAttributes } from 'react';
import { toApp } from '../../lib/display';
import { place, type Placed, type Rect } from '../../lib/helpplace';

export const GAP = 8;
const app = (r: Rect): Rect => ({ x: toApp(r.x), y: toApp(r.y), w: toApp(r.w), h: toApp(r.h) });

type FloatingProps = { anchor: Rect; maxH?: number } & HTMLAttributes<HTMLDivElement>;
export function Floating({ anchor, maxH, style, ...rest }: FloatingProps) {
  const ref = useRef<HTMLDivElement>(null), [box, setBox] = useState<Placed>();
  useLayoutEffect(() => {
    const el = ref.current!, view = () => ({ x: 0, y: 0, w: toApp(innerWidth), h: toApp(innerHeight) });
    const run = () => {
      const { maxWidth, maxHeight } = el.style;
      el.style.maxWidth = el.style.maxHeight = '';
      const b = el.getBoundingClientRect(), w = b.width, h = b.height;
      el.style.maxWidth = maxWidth; el.style.maxHeight = maxHeight;
      const next = place(app(anchor), { w: toApp(w), h: toApp(h) }, view(), GAP);
      setBox(was => was && was.x === next.x && was.y === next.y && was.w === next.w && was.h === next.h && was.side === next.side ? was : next);
    };
    run();
    const watch = new MutationObserver(run);
    watch.observe(el, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [anchor]);
  return <div ref={ref} {...rest} data-placed={box ? '' : undefined} style={{ ...style, ...(box ? { left: box.x, top: box.y, maxWidth: box.w, maxHeight: box.h } : { maxHeight: maxH }) }} />;
}

export const HelpTip = ({ text, anchor }: { text: string; anchor: Rect }) =>
  <Floating role="tooltip" id="xo-help-tip" className="xo-help-tip" anchor={anchor}>{text}</Floating>;
