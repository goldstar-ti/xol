// Asks for one key on a small drawing of the current layer before the wizard starts.
import { editable } from '../../../lib/ops';
import { cur, useStore } from '../../../lib/store';
import { useRun } from '../../../lib/wizardrun';
import { Board } from './Board';
import { resetSpread } from './Spread';
import { SETUP_KEY } from './setupKey';

export function KeyPicker({ onStart }: { onStart(): void }) {
  const s = useStore(), { layout } = cur(s), ok = !!layout && editable(layout);
  return <section className="xo-wiz-pick" aria-label="Pick a key">
    <h3>Pick the key to set up</h3>
    <p className="wb-intro">{ok ? 'Click one key on the layer below, then select Start.' : 'This layout is read only. Duplicate it in Layouts, then start this wizard again.'}</p>
    <Board sel={s.sel.slice(0, 1)} zoom={1.2} onSel={sel => s.set({ sel: sel.slice(-1) })} />
    <button className="wb-btn wb-btn-primary" disabled={!ok || s.sel.length !== 1} onClick={() => { resetSpread(); useRun.getState().begin(SETUP_KEY); onStart(); }}>Start {SETUP_KEY.title}</button>
  </section>;
}
