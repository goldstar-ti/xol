// The keyboard between its toolbar and its bottom bands, with a lime handle on the lower edge of each row height.
import { useMemo, useRef, type ReactNode } from 'react';
import { useStore } from '../lib/store';
import { useConfirm } from './Confirm';
import { edges, place, type Metrics } from '../lib/geom';
import { dragDp, type Band } from '../lib/prefs';
import type { Layer } from '../lib/types';
import { Handle } from './wb';

type Props = { layer: Layer; m: Metrics; bands: Band[]; zoom: number; writable: boolean; onSet(key: string, dp: number): void; children: ReactNode };
const TOP = ['toolbar_height', 'toolbar_second_row_height'], BOTTOM = ['bottom_row_height', 'arrow_row_height'];

export function RowHandles({ layer, m, bands, zoom, writable, onSet, children }: Props) {
  const [dialog, ask] = useConfirm(), { rects, H } = useMemo(() => place(layer, m), [layer, m]), at = useRef<Record<string, number>>({});
  const e = edges(rects, H, m, zoom), by = (k: string) => bands.find(b => b.key === k)!;
  const startBackup = async () => {
    if (useStore.getState().doc?.kind !== 'layouts') return;
    const c = await ask({ title: 'Row heights are settings', message: 'A layouts file holds no settings. Start a settings backup beside this layout? Save backup then writes only the settings you change here, and importing it on the phone changes only those settings.', save: 'Start a backup' });
    if (c === 'save') useStore.getState().startBackup();
  };
  const handle = (b: Band, top?: number) => {
    const why = b.from === 'theme' ? 'The open theme sets this height. Change it in the theme.' : !writable ? 'Open a backup to change row heights.' : '';
    return <div className={top === undefined ? 'xo-edge xo-edge-end' : 'xo-edge'} style={top === undefined ? undefined : { top }}>
      {why ? <button className="wb-handle" data-line data-resize aria-label={`${b.name} height`} data-tip={why} disabled={b.from === 'theme'} aria-disabled onClick={b.from === 'theme' ? undefined : startBackup} />
        : <Handle label={`${b.name} height, ${Math.round(b.dp)} dp. Drag, or press an arrow key.`} line resize
          onDrag={(_, dy) => { const v = at.current[b.key] = dragDp(b.key, at.current[b.key] ?? b.dp, dy, zoom); onSet(b.key, v); }} onEnd={() => { delete at.current[b.key]; }} />}
    </div>;
  };
  const stripe = (k: string) => { const b = by(k); return <div key={k} className="xo-stripe" data-off={b.off || undefined} data-theme={b.from === 'theme' || undefined} style={{ height: b.dp * zoom }}>
    <span>{b.name}</span>{handle(b)}</div>; };
  return <div className="xo-stack">
    {TOP.map(stripe)}
    <div className="xo-kb">{children}
      {e.number !== undefined && handle(by('number_row_height'), e.number)}
      {handle(by('key_height'), e.keys)}
    </div>
    {BOTTOM.map(stripe)}{dialog}
  </div>;
}
