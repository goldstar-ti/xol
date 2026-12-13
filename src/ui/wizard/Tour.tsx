import { useEffect, useState } from 'react';
import { useCanvas } from '../../lib/canvas';
import type { Stop } from '../../lib/tour';
import { REGISTRY, titleOf } from '../registry';
import { useStore } from '../../lib/store';

// Spotlights one card at a time with Next, Back and Done. Esc ends it. Nothing is edited; a hidden card is shown, not changed otherwise.
export function Tour({ stops, onDone }: { stops: Stop[]; onDone(): void }) {
  const [i, setI] = useState(0), stop = stops[i], hidden = useCanvas(s => s.hidden), show = useCanvas(s => s.show), s = useStore();
  const [was] = useState(() => useCanvas.getState().hidden), title = (id: string) => { const e = REGISTRY.find(r => r.id === id); return e ? titleOf(e, s) : id; };
  useEffect(() => { if (hidden.includes(stop.card)) show(stop.card); }, [stop.card, hidden, show]);
  useEffect(() => {
    const card = document.querySelector<HTMLElement>(`[data-card="${stop.card}"]`);
    const el = (stop.selector && card?.querySelector<HTMLElement>(stop.selector)) || card;
    el?.setAttribute('data-tour', ''); el?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    return () => el?.removeAttribute('data-tour');
  }, [stop, hidden]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onDone]);
  return <aside className="xo-tour wb-card" role="dialog" aria-label="Tour" aria-live="polite">
    <h2>{title(stop.card)} <span>{i + 1} of {stops.length}</span></h2>
    <p>{stop.text}</p>
    {was.includes(stop.card) && <p className="wb-note">This card was hidden, so the tour has shown it.</p>}
    <div className="wb-dialog-actions">
      <button className="wb-btn" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
      {i < stops.length - 1 ? <button className="wb-btn wb-btn-primary" autoFocus onClick={() => setI(i + 1)}>Next</button> : <button className="wb-btn wb-btn-primary" autoFocus onClick={onDone}>Done</button>}
      {i < stops.length - 1 && <button className="wb-btn" onClick={onDone}>Done</button>}
    </div>
  </aside>;
}
