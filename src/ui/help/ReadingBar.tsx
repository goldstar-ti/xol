// The reading bar: icon-only controls that set how help text reads, in three layouts. One panel is open at a time, and Escape or a press outside closes it.
import { useEffect, useRef, useState } from 'react';
import { greyed } from '../../lib/reading';
import { LAYOUTS, useReading, type Layout } from '../../lib/readstate';
import { IconBtn } from '../wb';
import { CTLS, label, SIX, valueText, type Ctl } from './ReadingControls';
import { More, Presets } from './ReadingPanels';
import { Editor, RBtn, stepBy } from './ReadingParts';

const LAYOUT_NAME: Record<Layout, string> = { row: 'Show one row of icons', six: 'Show six icons and a panel', pairs: 'Show minus and plus pairs' };
const LAYOUT_ICON: Record<Layout, string> = { row: 'layout', six: 'layout-six', pairs: 'layout-pairs' };

export const ReadingToggle = () => {
  const { open, toggle } = useReading();
  return <IconBtn bare icon="reading" label="Reading settings" pressed={open} onClick={toggle} />;
};

export function ReadingBar() {
  const { reading: r, layout, set, reset, setLayout } = useReading(), [panel, setPanel] = useState<string | null>(null), ref = useRef<HTMLDivElement>(null), [note, setNote] = useState('');
  useEffect(() => {
    if (!panel) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setPanel(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setPanel(null); } };
    addEventListener('pointerdown', away, true); addEventListener('keydown', esc, true);
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc, true); };
  }, [panel]);

  const grey = greyed(r), flip = (id: string) => setPanel(p => p === id ? null : id);
  const shown = layout === 'six' ? SIX.flatMap(k => CTLS.find(c => c.key === k) ?? []) : CTLS;
  const ctl = (c: Ctl) => {
    const g = c.axis ? grey[c.axis] : undefined, id = String(c.key), tip = `${label(c)}: ${valueText(r, c)}`;
    if (c.kind === 'bool') return <RBtn key={id} icon={c.icon} name={`Change the ${c.name}`} tip={tip} grey={g} on={r[c.key] as boolean} onClick={() => set({ [c.key]: !r[c.key] })} />;
    const main = <RBtn key={id} icon={c.icon} name={`Change the ${c.name}`} tip={tip} grey={g} open={panel === id} onClick={() => flip(id)} />;
    if (layout !== 'pairs' || c.kind !== 'num') return main;
    return [<RBtn key={`${id}-minus`} icon="minus" name={`Decrease the ${c.name}`} grey={g} onClick={() => set({ [c.key]: stepBy(r, c, -1) })} />, main,
      <RBtn key={`${id}-plus`} icon="plus" name={`Increase the ${c.name}`} grey={g} onClick={() => set({ [c.key]: stepBy(r, c, 1) })} />];
  };
  const say = (t: EventTarget) => { const b = t instanceof Element ? t.closest('button,input') : null; if (b && ref.current?.contains(b)) setNote(b.getAttribute('data-tip') ?? b.getAttribute('aria-label') ?? ''); };
  const quiet = () => { if (!ref.current?.contains(document.activeElement)) setNote(''); };
  const open = CTLS.find(c => String(c.key) === panel);
  return <div ref={ref} className="xo-readbar" role="group" aria-label="Reading settings" data-read-open={panel ? '' : undefined}
    onPointerOver={e => say(e.target)} onFocus={e => say(e.target)} onPointerLeave={quiet} onBlur={() => setNote('')}>
    <div className="xo-readrow">
      {shown.map(ctl)}
      {layout === 'six' && <RBtn icon="settings" name="More reading settings" open={panel === 'more'} onClick={() => flip('more')} />}
      <RBtn icon="presets" name="Saved reading settings" open={panel === 'presets'} onClick={() => flip('presets')} />
      {LAYOUTS.map(l => <RBtn key={l} icon={LAYOUT_ICON[l]} name={LAYOUT_NAME[l]} on={layout === l} onClick={() => setLayout(l)} />)}
      <RBtn icon="reset" name="Reset reading settings" onClick={reset} />
    </div>
    <p className="xo-read-note">{note || '\u00a0'}</p>
    {panel && <div className="xo-readpanel">
      {open && <Editor c={open} r={r} set={set} />}
      {panel === 'more' && <More r={r} set={set} />}
      {panel === 'presets' && <Presets />}
    </div>}
  </div>;
}
