// One grid for every panel that lays its contents out in columns. Pick a panel, then drag the divider sideways to add or remove a column.
import { useState, type CSSProperties } from 'react';
import { usePreview } from '../../lib/preview';
import { Pin, px, Readout, Spot, useSlide } from './kit';
import { useAuto } from './panelkit';

type Panel = { name: string; cols: string; gap?: string; icon?: string; auto?: number };
const PANELS: Panel[] = [
  { name: 'Toolbox', cols: 'toolbox_columns', gap: 'toolbox_cell_spacing' }, { name: 'Clipboard', cols: 'clipboard_grid_columns' }, { name: 'Gallery', cols: 'gallery_columns' },
  { name: 'GIFs', cols: 'gif_per_row' }, { name: 'Stickers', cols: 'sticker_per_row' }, { name: 'Snippets', cols: 'snippet_grid_columns' },
  { name: 'Launcher', cols: 'launcher_grid_columns', icon: 'launcher_icon_size', auto: 3 }, { name: 'Media', cols: 'media_grid_columns', gap: 'media_grid_spacing' },
];
export const FIELDS: string[] = PANELS.flatMap(({ cols, gap, icon }) => [cols, gap, icon].filter((f): f is string => !!f));

export const GRID = { x: 206, y: 16, w: 372, h: 222, pad: 10 }, ROWS = 3, COL_PX = 60, ICON_Z = 0.5, ICON = 22, GAP = 8, AUTO = 4;
// One cell's size in px for `n` columns and a gap of `gap` px.
export const cellOf = (n: number, gap: number) => ({ w: (GRID.w - 2 * GRID.pad - (n - 1) * gap) / n, h: (GRID.h - 2 * GRID.pad - (ROWS - 1) * gap) / ROWS });
const pt = (x: number, y: number): [string, string] => [px(x), px(y)];

function View({ d }: { d: Panel }) {
  const cols = useAuto(d.cols, 1 / COL_PX, 'x', AUTO, d.auto), gap = useSlide(d.gap ?? d.cols, 1, 's', GAP), icon = useSlide(d.icon ?? d.cols, Math.SQRT2 / ICON_Z, 's', ICON / ICON_Z);
  const n = cols.shown, g = d.gap ? gap.shown : GAP, i = d.icon ? icon.shown * ICON_Z : ICON, c = cellOf(n, g), x = GRID.x + GRID.pad, y = GRID.y + GRID.pad;
  return <>
    <div className="xo-pw-grid" style={{ left: px(GRID.x), top: px(GRID.y), width: px(GRID.w), height: px(GRID.h), '--n': n, '--g': px(g) } as CSSProperties}>
      {Array.from({ length: n * ROWS }, (_, k) => <span key={k} className="xo-pw-gcell"><span className="xo-pw-gicon" style={{ width: px(i), height: px(i) }} /></span>)}</div>
    <div className="xo-pw-divider" style={{ left: px(GRID.x + GRID.w / 2), top: px(GRID.y), height: px(GRID.h) }} />
    <Spot label="Columns: drag sideways" at={pt(GRID.x + GRID.w / 2, GRID.y + GRID.h / 2)} a={cols} />
    <Pin at={pt(GRID.x + GRID.w / 2 + 14, GRID.y + GRID.h / 2 - 10)}><Readout f={d.cols} pre="columns" /></Pin>
    {d.gap && <><Spot label="Cell spacing" at={pt(x + c.w + g / 2, y + c.h + g / 2)} a={gap} />
      <Pin at={pt(x + c.w + g / 2 + 14, y + c.h + g / 2 - 10)}><Readout f={d.gap} pre="spacing" /></Pin></>}
    {d.icon && <><Spot label="Icon size" at={pt(x + c.w / 2 + i / 2, y + c.h / 2 + i / 2)} a={icon} />
      <Pin at={pt(GRID.x + 8, GRID.y + 6)}><Readout f={d.icon} pre="icon" /></Pin></>}
  </>;
}

export function Grids() {
  const [at, pick] = useState(0), p = usePreview();
  return <div className="xo-scene xo-s-pw-gr">
    <div className="xo-pw-ground" />
    <div className="xo-pw-list" role="group" aria-label="Panel">
      {PANELS.map(({ name, cols }, i) => { const r = p.get(cols); return <button key={name} className="xo-pw-item" aria-pressed={i === at} onClick={() => pick(i)}>
        <b>{name}</b><span>{r.from === 'yours' ? r.value : 'Default'}</span></button>; })}</div>
    <View key={PANELS[at].cols} d={PANELS[at]} />
    <p className="xo-note xo-pw-gnotes">Drag the divider sideways to add or remove a column.<br />Each panel keeps its own count.</p>
  </div>;
}
