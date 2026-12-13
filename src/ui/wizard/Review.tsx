import { changed } from '../../lib/wizard';
import { useRun } from '../../lib/wizardrun';
import { useStore } from '../../lib/store';

const show = (v: unknown) => { const t = v === undefined ? '(none)' : JSON.stringify(v); return t.length > 60 ? `${t.slice(0, 60)}...` : t; };

export function Review() {
  const { start, live, skip, toggle } = useRun(), doc = useStore(s => s.doc), groups = changed(start, live ?? doc);
  return <section className="xo-wiz-review">
    <h3>Review your changes</h3>
    <p className="wb-intro">Every change is ticked. Clear a tick to put that area back as it was, then select Finish.</p>
    {groups.size === 0 && <p className="wb-empty">Nothing has changed. Select Finish to close the wizard, or Back to make a change.</p>}
    {[...groups].map(([g, list]) => <label key={g} className="xo-wiz-tick">
      <input type="checkbox" checked={!skip.includes(g)} onChange={() => toggle(g)} />
      <span><code>{g}</code> {list.length.toLocaleString()} {list.length === 1 ? 'change' : 'changes'}
        {list.length === 1 && <span className="xo-detail">{show(list[0].a)} to {show(list[0].b)}</span>}</span>
    </label>)}
  </section>;
}
