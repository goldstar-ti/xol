import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useStore } from '../../lib/store';
import { stepList, useRun } from '../../lib/wizardrun';
import { tourFor, type Stop } from '../../lib/tour';
import { stepsFor } from '../../lib/wizard';
import { useConfirm } from '../Confirm';
import { REGISTRY } from '../registry';
import { ChangeList } from './ChangeList';
import { GoalScreen } from './GoalScreen';
import { Review } from './Review';
import { KEY_TOUR, SETUP_KEY } from './key/setupKey';
import { MANY_TOUR, SETUP_MANY } from './many/setupMany';
import { StepFrame, StepHelp } from './StepFrame';
import { Tour } from './Tour';

const TOURS: Record<string, Stop[]> = { [SETUP_KEY.id]: KEY_TOUR, [SETUP_MANY.id]: MANY_TOUR };

export function WizardStage() {
  const run = useRun(), doc = useStore(s => s.doc), { wizard, at, live } = run, dlg = useRef<HTMLDialogElement>(null), [confirm, ask] = useConfirm(), [tour, setTour] = useState<Stop[]>([]);
  const steps = stepList(run, doc), step = steps[at], reviewing = !!wizard && at === steps.length && at >= 0, left = wizard ? stepsFor(wizard, run.goal, doc).more.filter(s => !run.extra.includes(s.id)) : [];
  useEffect(() => { const d = dlg.current; if (d && !!wizard !== d.open) wizard ? d.showModal() : d.close(); }, [wizard]);
  useEffect(() => () => useRun.getState().compare(false), []);
  const leave = async () => { run.compare(false); if (!run.dirty() || await ask({ title: 'Cancel this wizard?', message: 'Select Discard my changes to put the document back exactly as it was when you started. Select Cancel to keep editing.', save: 'Discard my changes' }) === 'save') run.cancel(); };
  const finish = async () => {
    const { stops } = tourFor(TOURS[wizard!.id] ?? [], steps.map(s => s.id), REGISTRY.map(e => e.id));
    run.finish();
    if (stops.length && await ask({ title: 'Show me where these live?', message: 'The tour shows, card by card, where the controls you used sit on the canvas. It changes nothing.', save: 'Show me where' }) === 'save') setTour(stops);
  };
  const hold = (on: boolean) => (e: KeyboardEvent) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); if (!e.repeat || !on) run.compare(on); };
  const enter = (e: KeyboardEvent) => { if (e.key === 'Enter' && !live && at >= 0 && !/^(BUTTON|TEXTAREA|SELECT|A|SUMMARY)$/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); reviewing ? finish() : run.next(); } };
  const nav = (i: number, text: string) => <button key={text} className="wb-btn" aria-current={i === at ? 'step' : undefined} aria-pressed={i === at} disabled={!!live || at < 0} onClick={() => run.go(i)}>{text}</button>;
  return <>
    <dialog ref={dlg} className="wb-dialog xo-wiz" aria-label={wizard?.title} onKeyDown={enter} onCancel={e => { e.preventDefault(); leave(); }} onClose={() => { if (useRun.getState().wizard) dlg.current?.showModal(); }}>
      {wizard && <div>
        <header className="xo-wiz-top">
          <h2>{wizard.title}</h2>
          <nav className="xo-wiz-steps" aria-label="Steps">{at >= 0 && steps.map((s, i) => nav(i, s.title))}{at >= 0 && nav(steps.length, 'Review')}</nav>
          {left.length > 0 && at >= 0 && <details className="xo-wiz-more"><summary>More steps</summary>
            {left.map(s => <button key={s.id} className="wb-btn" disabled={!!live} onClick={() => run.more(s.id)}>Add {s.title}</button>)}</details>}
          <button className="wb-btn" aria-pressed={!!live} data-tip="Hold to see the document as it was when you started" onPointerDown={() => run.compare(true)} onPointerUp={() => run.compare(false)}
            onPointerCancel={() => run.compare(false)} onPointerLeave={() => run.compare(false)} onBlur={() => run.compare(false)} onKeyDown={hold(true)} onKeyUp={hold(false)}>Hold to compare</button>
          <button className="wb-btn" onClick={leave}>Cancel</button>
        </header>
        {live && <p className="wb-alert" role="status">Showing the document as it was when you started. Let go to come back to your edits.</p>}
        <div className="xo-wiz-main" inert={!!live}>
          <div className="xo-wiz-stage">{at < 0 ? <GoalScreen /> : reviewing ? <Review /> : step && <StepFrame key={step.id} wizard={wizard} step={step} />}</div>
          <aside className="xo-wiz-side">{step && <StepHelp ids={step.help} />}<ChangeList /></aside>
        </div>
        <footer className="wb-dialog-actions" inert={!!live}>
          {at >= 0 && <button className="wb-btn" onClick={run.back}>Back</button>}
          {at >= 0 && (reviewing ? <button className="wb-btn wb-btn-primary" onClick={finish}>Finish</button> : <button className="wb-btn wb-btn-primary" onClick={run.next}>Next</button>)}
        </footer>
      </div>}
    </dialog>{confirm}{tour.length > 0 && <Tour stops={tour} onDone={() => setTour([])} />}
  </>;
}
