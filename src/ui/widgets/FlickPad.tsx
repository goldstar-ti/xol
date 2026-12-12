// A three by three grid with the key in the centre and one input per flick direction.
import { agree, FLICK_GRID } from '../../lib/keyedit';
import type { Key, Obj } from '../../lib/types';
import { label } from '../Field';

type Props = { keys: Key[]; look: React.CSSProperties; merge(field: string, p: Obj): void };

export function FlickPad({ keys, look, merge }: Props) {
  return <div className="xo-flick">
    {FLICK_GRID.map((d, n) => {
      if (!d) return <span key={n} className="wb-key" style={look}>{keys[0].label}</span>;
      const ok = agree(keys, k => k.flick[d]);
      return <input key={d} className="wb-input" aria-label={`Flick ${label(d).toLowerCase()}`} value={ok ? keys[0].flick[d] ?? '' : ''} placeholder={ok ? label(d) : 'Mixed'}
        onChange={e => merge('flick', { [d]: e.target.value || null })} />;
    })}
  </div>;
}
