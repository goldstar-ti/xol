// Help settings: hover help on or off, and how long to wait before the quick label and before rich help. Saved by helpstate.
import { useEffect, useRef } from 'react';
import { useHelp } from '../../lib/helpstate';
import type { Field as F } from '../../lib/types';
import { Field } from '../Field';
import { Row } from '../wb';

const delay = (k: string): F => ({ k, t: 'float', g: '', nullable: false });
const LABEL = delay('Quick label delay in seconds'), RICH = delay('Rich help delay in seconds');

export function HelpSettings({ open, onClose }: { open: boolean; onClose(): void }) {
  const dlg = useRef<HTMLDialogElement>(null), { hover, labelDelay, richDelay, follow, advice, hiddenAdvice, setHover, setDelay, setFollow, setAdvice, showAllAdvice } = useHelp();
  useEffect(() => { const d = dlg.current; if (d && open !== d.open) open ? d.showModal() : d.close(); }, [open]);
  return <dialog ref={dlg} className="wb-dialog" aria-label="Help settings" onClose={onClose}>
    {open && <div>
      <div className="wb-dialog-head"><h2>Help settings</h2></div>
      <p>Hover help shows a quick label, then full help for a WM Keyboard setting. Delays run from 0 to 5 seconds, and rich help never comes before the label.</p>
      <Row label="Hover help"><input type="checkbox" className="wb-toggle" aria-label="Hover help" checked={hover} onChange={e => setHover(e.target.checked)} /></Row>
      <Row label="Pinned help follows the pointer"><input type="checkbox" className="wb-toggle" aria-label="Pinned help follows the pointer" checked={follow} onChange={e => setFollow(e.target.checked)} /></Row>
      <p>Follow shows the next help you open in the newest pinned panel that is not locked. Stay keeps each panel on its topic, and hovering opens the usual popover.</p>
      <Row label="Show advice on cards"><input type="checkbox" className="wb-toggle" aria-label="Show advice on cards" checked={advice} onChange={e => setAdvice(e.target.checked)} /></Row>
      <p>Each visual card has one line of advice under its title. Hide one with its close button, or switch them all off here.</p>
      <button type="button" className="wb-btn" disabled={!hiddenAdvice.length} data-tip={hiddenAdvice.length ? undefined : 'No advice is hidden. Hide the advice on a card and this turns on.'} onClick={showAllAdvice}>Show hidden advice again</button>
      <Field row f={LABEL} value={labelDelay / 1000} onChange={v => setDelay('label', (v ?? 0.5) * 1000)} />
      <Field row f={RICH} value={richDelay / 1000} onChange={v => setDelay('rich', (v ?? 2) * 1000)} />
      <div className="wb-dialog-actions"><button type="button" className="wb-btn wb-btn-primary" onClick={onClose}>Close</button></div></div>}
  </dialog>;
}
