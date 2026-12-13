// One help entry, drawn the same way in the popover, the wizards, the manual and the review card.
import { fieldOf, rangeText, valueLines } from '../../lib/help';
import type { Entry } from '../../lib/helptypes';
import { Tag } from '../wb';
import { ManualRef, type Go } from './ManualText';

type Props = { entry: Entry; compact?: boolean; go?: Go; onOpen?(id: string): void };

export function HelpEntry({ entry: e, compact, go, onOpen }: Props) {
  const lines = valueLines(e), range = rangeText(e.id), links = (ids: string[]) => ids.map(id => <button key={id} className="wb-tag xo-help-tag" onClick={() => onOpen?.(id)}>{id}</button>);
  return <article className="xo-hentry">
    <header className="xo-help-head"><h3>{e.title}</h3><Tag>{e.kind}</Tag></header>
    <p>{e.summary}</p>
    {e.tryIt && <section className="xo-help-sec"><h4>Try it</h4><p>{e.tryIt}</p></section>}
    {lines.length > 0 && <section className="xo-help-sec"><h4>What each value does</h4>
      <dl className="xo-help-values">{lines.map(l => <div key={l.label}><dt>{l.label}</dt><dd>{l.text}</dd></div>)}</dl></section>}
    {(e.path.length > 0 || e.route) && <p className="xo-help-path">On the phone: {e.path.join(' / ')}{e.route && <code>{e.route}</code>}</p>}
    {!compact && <details className="xo-help-tech"><summary>Technical detail</summary>
      <div className="xo-help-sec"><dl className="xo-help-values">
        <div><dt>Stored name</dt><dd><code>{fieldOf(e.id)}</code></dd></div>
        {range && <div><dt>Range</dt><dd>{range}</dd></div>}
        {e.since && <div><dt>Since</dt><dd>{e.since}</dd></div>}
      </dl>
      <p>{e.technical}</p></div>
    </details>}
    {(e.depends.length > 0 || e.affects.length > 0) && <div className="xo-help-links">
      {e.depends.length > 0 && <span>Depends on</span>}{links(e.depends)}
      {e.affects.length > 0 && <span>Affects</span>}{links(e.affects)}
    </div>}
    {!e.confirmed && <div className="wb-alert"><span className="wb-alert-title">Not confirmed on the phone</span><span>{e.basis}</span></div>}
    {!compact && e.manual.map(m => <section key={`${m.page}#${m.anchor}`} className="xo-help-sec">
      <h4>From the manual: {m.page}</h4><ManualRef page={m.page} anchor={m.anchor} go={go} /></section>)}
  </article>;
}
