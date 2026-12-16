// Wraps a help entry so it reads the shared reading settings. Every window reads one store, so one change restyles all open help.
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { loadFont } from '../../lib/fonts';
import { toVars } from '../../lib/reading';
import { useReading } from '../../lib/readstate';

export function ReadWrap({ children }: { children: ReactNode }) {
  const r = useReading(s => s.reading);
  useEffect(() => { for (const f of [r.font, r.tableFont, r.codeFont]) if (f) loadFont(f).catch(() => {}); }, [r.font, r.tableFont, r.codeFont]);
  return <div className="xo-read" data-theme={r.theme} data-boxed={r.theme !== 'app' || r.background ? '' : undefined} style={toVars(r) as CSSProperties}>{children}</div>;
}
