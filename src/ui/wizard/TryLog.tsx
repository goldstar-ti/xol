// What the Try panel reports: the text typed, the event log with times, the values read, and the rules used in this press.
import { armOf, capitalOf, returnOf } from '../../lib/gesture/flick';
import { RULES } from '../../lib/gesture/rules';
import type { Shift } from '../../lib/gesture/types';
import { DIRECTIONS } from '../../schema/key.fields';
import type { Key } from '../../lib/types';
import { label } from '../Field';
import { UNSURE } from '../widgets/kit';

export type Line = { t: number; text: string };

export const ruleRows = (ids: string[]) => ids.flatMap(id => RULES.filter(r => r.id === id)).map(r => ({ ...r, mark: r.test ? `Ported from ${r.test}` : UNSURE }));

const Rules = ({ ids }: { ids: string[] }) => <ul className="xo-try-rules">{ruleRows(ids).map(r =>
  <li key={r.id}>{r.text} <span className="wb-note" data-unsure={r.test ? undefined : ''}>{r.mark}</span></li>)}</ul>;

export type Arm = { dir: string; types: string; back: string | null; live: boolean };
// Each flick arm of the key with what it types under this shift, and what swiping out and back would do.
export const armRows = (key: Key, shift: Shift, now: { dir: string | null; returned: boolean }): Arm[] => DIRECTIONS.flatMap(dir => {
  const a = armOf(key, dir);
  if (!a) return [];
  const up = shift !== 'off', ret = returnOf(key, dir), cap = capitalOf(key, dir);
  const types = 'act' in a ? `the ${a.act.action.type} action` : `"${up ? key.flickShift?.[dir] || a.text.toUpperCase() : a.text}"`;
  return [{ dir, types, back: ret ? `the ${ret.action.type} action` : cap ? `"${cap}"` : null, live: now.dir === dir }];
});

type Props = { text: string; log: Line[]; used: string[]; values: [string, string][]; arms: Arm[]; onClear(): void };

export function TryLog({ text, log, used, values, arms, onClear }: Props) {
  return <div className="xo-try-log">
    <div className="xo-cluster"><input className="wb-input" readOnly aria-label="Typed text" placeholder="What you type shows here." value={text} />
      <button className="wb-btn" onClick={onClear}>Clear text and log</button></div>
    <h4>Values used</h4>
    <ul>{values.map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
    <h4>Flick arms</h4>
    {arms.length ? <ul>{arms.map(a => <li key={a.dir} aria-current={a.live || undefined}>{label(a.dir)} types {a.types}{a.back ? `, and out and back types ${a.back}` : ''}{a.live ? ' (the finger is pulling this way)' : ''}.</li>)}</ul> : <p className="wb-empty">This key has no flick arms.</p>}
    <h4>Rules used in this press</h4>
    {used.length ? <Rules ids={used} /> : <p className="wb-empty">Press the key to see which rules it follows.</p>}
    <h4>Events</h4>
    {log.length ? <ol className="xo-try-events">{log.map((l, i) => <li key={i}><span className="wb-note">{l.t} ms</span> {l.text}</li>)}</ol> : <p className="wb-empty">No events yet.</p>}
    <details><summary>All rules and where each came from</summary><Rules ids={RULES.map(r => r.id)} /></details>
  </div>;
}
