import { changed } from '../../lib/wizard';
import { useRun } from '../../lib/wizardrun';
import { useStore } from '../../lib/store';

export function ChangeList() {
  const { start, live } = useRun(), doc = useStore(s => s.doc), groups = changed(start, live ?? doc);
  return <section className="xo-wiz-changes" aria-label="Changes so far">
    <h4>{groups.size.toLocaleString()} changed {groups.size === 1 ? 'area' : 'areas'} so far</h4>
    {groups.size === 0 && <p className="wb-empty">Nothing has changed yet. Edit a field to see it here.</p>}
    <ul>{[...groups].map(([g, list]) => <li key={g}><code>{g}</code> <span>{list.length.toLocaleString()} {list.length === 1 ? 'change' : 'changes'}</span></li>)}</ul>
  </section>;
}
