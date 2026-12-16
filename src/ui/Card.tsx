import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import type { Box, Mode } from '../lib/canvas';
import { Icon } from './Icon';
import { useHelp } from '../lib/helpstate';
import { IconBtn } from './wb';

export type WidgetProps = {
  id: string; title: string; advice?: string; caption?: string; actions?: ReactNode; hidden?: boolean;
  w: number; h: number; minW: number; minH: number; children: (box: Box) => ReactNode;
};
type Ptr = (e: PointerEvent) => void;
export type Ctl = {
  down(mode: Mode): Ptr; move: Ptr; up: Ptr; cancel: Ptr; key(mode: Mode): (e: KeyboardEvent) => void;
  fit(): void; pin(): void; hide(): void; raise(): void;
};

export function Card({ p, b, pinned, z, on, line }: { p: WidgetProps; b: Box; pinned: boolean; z: number; on: Ctl; line?: string }) {
  const grip = (mode: Mode, cls: string, what: string) =>
    <button className={cls} data-tip={what} aria-label={`${what} ${p.title}. Drag, double-click to fit, or press an arrow key.`} disabled={pinned}
      onPointerDown={on.down(mode)} onPointerMove={on.move} onPointerUp={on.up} onPointerCancel={on.cancel} onKeyDown={on.key(mode)} onDoubleClick={on.fit} />;
  return <section className="wb-card xo-widget" data-card={p.id} style={{ left: b.x, top: b.y, width: b.w, height: b.h, zIndex: z }} onPointerDown={on.raise}>
    <header className="wb-card-bar" onPointerDown={on.down('move')} onPointerMove={on.move} onPointerUp={on.up} onPointerCancel={on.cancel}>
      <button className="wb-icon-bare xo-grab" data-tip="Move card" aria-label={`Move ${p.title}. Drag, or press an arrow key.`} disabled={pinned} onKeyDown={on.key('move')}><Icon id="grip-icon" /></button>
      <h2 data-help={p.advice ? `card:${p.id}` : undefined}>{p.title}</h2>{p.caption && <span>{p.caption}</span>}{p.actions}
      <IconBtn bare icon="fit" label={`Fit ${p.title} to its content`} hint="Fit to content" disabled={pinned} onClick={on.fit} />
      <IconBtn bare icon="pin" label={pinned ? `Unpin ${p.title}` : `Pin ${p.title}`} pressed={pinned} onClick={on.pin} />
      <IconBtn bare icon="eye" label={`Hide ${p.title}`} onClick={on.hide} />
    </header>
    {line && <p className="xo-advice">{line}<IconBtn bare icon="close" label="Hide this advice" onClick={() => useHelp.getState().hideAdvice(p.id)} /></p>}
    <div className="xo-widget-body">{p.children(b)}</div>
    {grip('left', 'xo-grip-l', 'Resize from the left')}
    {grip('size', 'xo-grip', 'Resize')}
  </section>;
}
