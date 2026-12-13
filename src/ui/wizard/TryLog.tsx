// What the Try panel reports: the text typed, the event log with times, the values read, and the rules used in this press.
import { RULES } from '../../lib/gesture/rules';
import { UNSURE } from '../widgets/kit';

export type Line = { t: number; text: string };

export const ruleRows = (ids: string[]) => ids.flatMap(id => RULES.filter(r => r.id === id)).map(r => ({ ...r, mark: r.test ? `Ported from ${r.test}` : UNSURE }));

const Rules = ({ ids }: { ids: string[] }) => <ul className="xo-try-rules">{ruleRows(ids).map(r =>
  <li key={r.id}>{r.text} <span className="wb-note" data-unsure={r.test ? undefined : ''}>{r.mark}</span></li>)}</ul>;

type Props = { text: string; log: Line[]; used: string[]; values: [string, string][]; onClear(): void };

export function TryLog({ text, log, used, values, onClear }: Props) {
  return <div className="xo-try-log">
    <div className="xo-cluster"><input className="wb-input" readOnly aria-label="Typed text" placeholder="What you type shows here." value={text} />
      <button className="wb-btn" onClick={onClear}>Clear text and log</button></div>
    <h4>Values used</h4>
    <ul>{values.map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
    <h4>Rules used in this press</h4>
    {used.length ? <Rules ids={used} /> : <p className="wb-empty">Press the key to see which rules it follows.</p>}
    <h4>Events</h4>
    {log.length ? <ol className="xo-try-events">{log.map((l, i) => <li key={i}><span className="wb-note">{l.t} ms</span> {l.text}</li>)}</ol> : <p className="wb-empty">No events yet.</p>}
    <details><summary>All rules and where each came from</summary><Rules ids={RULES.map(r => r.id)} /></details>
  </div>;
}
