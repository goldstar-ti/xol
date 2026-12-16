// Show me: spotlights the part of a card a setting or theme field changes, and previews its lowest, default and highest values. Nothing is written until Keep.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useCanvas } from '../../lib/canvas';
import { fieldOf } from '../../lib/help';
import type { Rect } from '../../lib/helpplace';
import { range, usePreview } from '../../lib/preview';
import { showCards, showValues, useShow } from '../../lib/showme';
import { useValue } from './useValue';

const WHICH = ['lowest', 'default', 'highest'] as const;
const text = (f: string, v: unknown) => { const u = (range(f) as { unit?: string } | undefined)?.unit; return u ? `${v} ${u}` : `${v}`; };

export function ShowMe({ id, onPin, onClear }: { id: string; onPin?(): void; onClear?(r: Rect): void }) {
  const f = /^(setting|theme):/.test(id) ? fieldOf(id) : '', card = f ? showCards.of(f) : undefined, p = usePreview(), mine = useValue(id);
  const { shown, start, pick, stop } = useShow(), on = shown?.id === id, clear = useRef(onClear);
  useLayoutEffect(() => { clear.current = onClear; });

  useLayoutEffect(() => {
    if (!on || !card) return;
    let marked: Element[] = [], raf = 0, tries = 0;
    const place = () => {
      const el = document.querySelector(`[data-card="${card.id}"]`);
      if (!el) { if (tries++ < 30) raf = requestAnimationFrame(place); return; }
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const hit = [...el.querySelectorAll(`[data-help="${id}"]`)];
      marked = hit.length ? hit : [...el.querySelectorAll('.xo-widget-body')];
      for (const m of marked) m.setAttribute('data-showme', '');
      const r = marked.map(m => m.getBoundingClientRect()), x = Math.min(...r.map(b => b.left)), y = Math.min(...r.map(b => b.top));
      clear.current?.({ x, y, w: Math.max(...r.map(b => b.right)) - x, h: Math.max(...r.map(b => b.bottom)) - y });
    };
    place();
    return () => { cancelAnimationFrame(raf); for (const m of marked) m.removeAttribute('data-showme'); };
  }, [on, card, id]);

  useEffect(() => {
    if (!on) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target instanceof Element && e.target.closest('[data-read-open]'))) stop(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [on, stop]);

  if (!card || (f.startsWith('theme.') && !p.theme)) return null;
  const vals = showValues(f), r = range(f), bounded = !!r && Object.values(vals).some(v => v !== undefined);
  const go = () => { onPin?.(); useCanvas.getState().show(card.id); start(id, f, card.id); };
  const back = mine?.value === undefined ? 'Your value comes back' : `${mine.from === 'yours' ? 'Your value' : 'The default'}, ${text(f, mine.value)}, comes back`;
  const status = shown?.v === undefined ? `Pick a value to show on the ${card.title} card. ${back} when you stop.` : `Showing the ${shown.which}, ${text(f, shown.v)}, on the ${card.title} card. ${back} when you stop.`;

  return <div className="xo-showme">
    {!on ? <button className="wb-btn" onClick={go}>Show me</button> : <>
      {bounded && WHICH.map(w => <button key={w} className="wb-btn" aria-disabled={vals[w] === undefined || undefined} aria-pressed={shown.which === w}
        data-tip={vals[w] === undefined ? `This setting has no ${w} value.` : undefined} onClick={() => vals[w] !== undefined && pick(w)}>Show the {w}</button>)}
      <button className="wb-btn" disabled={shown.v === undefined} onClick={() => { p.put(f, shown.v); stop(); }}>Keep this value</button>
      <button className="wb-btn" onClick={stop}>Stop showing</button>
      <p className="xo-showme-status" role="status">{status}</p>
    </>}
  </div>;
}
