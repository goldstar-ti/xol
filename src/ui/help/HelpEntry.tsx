// One help entry, drawn the same way in the popover, the wizards, the manual and the review card.
import { fieldOf, rangeText } from '../../lib/help';
import { STATUS_MARK } from '../../lib/helpextra';
import type { Entry } from '../../lib/helptypes';
import type { Read } from '../../lib/preview';
import { Tag } from '../wb';
import { DidNotHelp, Qr, Related, SinceMark, Values, Where } from './EntryExtras';
import { ManualRef, type Go } from './ManualText';

// `value` is the person's value for the Values guide; `area` names where a note goes, and only a caller that passes it gets the "This did not help" button (the review card has its own).
type Props = { entry: Entry; compact?: boolean; go?: Go; onOpen?(id: string): void; value?: Read; area?: string };

export function HelpEntry({ entry: e, compact, go, onOpen, value, area }: Props) {
  const range = rangeText(e.id), mark = STATUS_MARK[e.status];
  return <article className="xo-hentry">
    <header className="xo-help-head"><h3>{e.title}</h3><Tag>{e.kind}</Tag>{mark && <Tag>{mark}</Tag>}</header>
    <p>{e.summary}</p>
    {e.tryIt && <section className="xo-help-sec"><h4>Try it</h4><p>{e.tryIt}</p></section>}
    <Values e={e} value={value} />
    <SinceMark since={e.since} />
    <Where e={e} />
    <Qr key={e.id} e={e} />
    {!compact && e.kind !== 'card' && <details className="xo-help-tech"><summary>Technical detail</summary>
      <div className="xo-help-sec"><dl className="xo-help-values">
        <div><dt>Stored name</dt><dd><code>{fieldOf(e.id)}</code></dd></div>
        {range && <div><dt>Range</dt><dd>{range}</dd></div>}
        {e.since && <div><dt>Since</dt><dd>{e.since}</dd></div>}
      </dl>
      <p>{e.technical}</p></div>
    </details>}
    <Related e={e} onOpen={onOpen} />
    {!e.confirmed && <div className="wb-alert"><span className="wb-alert-title">Not confirmed on the phone</span><span>{e.basis}</span></div>}
    {!compact && e.manual.map(m => <section key={`${m.page}#${m.anchor}`} className="xo-help-sec">
      <h4>From the manual: {m.page}</h4><ManualRef page={m.page} anchor={m.anchor} go={go} /></section>)}
    {!compact && area && <DidNotHelp key={e.id} e={e} area={area} />}
  </article>;
}
