// A thin scale for a bounded number: floor, default, ceiling and a dot for the value. The dot is hollow while the default is what shows.
import type { CSSProperties } from 'react';
import { marks, scaleText, type Span } from '../lib/helpextra';

export function Scale({ r, value, own, under }: { r?: Span; value: unknown; own: boolean; under?: boolean }) {
  const m = marks(r, value);
  if (!m || !r) return null;
  return <span className="xo-scale" data-under={under || undefined} aria-hidden="true" data-tip={scaleText(r)} style={{ '--xo-def': m.def, '--xo-at': m.at } as CSSProperties}>
    {m.def !== undefined && <i className="xo-scale-def" />}{m.at !== undefined && <i className="xo-scale-dot" data-own={own || undefined} />}
  </span>;
}
