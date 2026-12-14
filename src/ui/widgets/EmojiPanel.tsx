// A sample emoji panel with discs for emoji. Drag a lime dot to size its cells, rows, tabs and extra height.
import type { CSSProperties } from 'react';
import { usePreview } from '../../lib/preview';
import { Pin, px, Readout, Spot, useSlide } from './kit';
import { useAuto } from './panelkit';

export const FIELDS = ['emoji_grid_cell_size', 'emoji_grid_emoji_size', 'emoji_grid_row_height', 'emoji_grid_columns', 'emoji_tab_min_width', 'emoji_panel_extra_height_dp'];
export const ZC = 1.5, ZE = 1.2, ZT = 1.8, ZH = 0.15, ROW_REST = 36, ROWS = 2, TABS = 6, GRID = { x: 30, y: 62, w: 528 }, BASE = 200;

// A cell's width in px: the panel's width shared out when you set a column count, otherwise the cell size.
export const cellW = (cell: number, columns: number) => columns > 0 ? GRID.w / columns : cell * ZC;
export const columnsOf = (cw: number, columns: number) => columns > 0 ? columns : Math.max(1, Math.floor(GRID.w / cw));
const pt = (x: number, y: number): [string, string] => [px(x), px(y)];

export function EmojiPanel() {
  const p = usePreview(), cell = useSlide('emoji_grid_cell_size', 1 / ZC), row = useAuto('emoji_grid_row_height', 1 / ZC, 'y', ROW_REST, ROW_REST);
  const em = useSlide('emoji_grid_emoji_size', Math.SQRT2 / ZE, 's'), tab = useSlide('emoji_tab_min_width', 1 / ZT), extra = useSlide('emoji_panel_extra_height_dp', 1 / ZH, 'y');
  const set = p.get('emoji_grid_columns').value ?? 0, cw = cellW(cell.shown, set), n = columnsOf(cw, set), rh = row.shown * ZC, d = em.shown * ZE, tw = tab.shown * ZT, H = BASE + extra.shown * ZH;
  return <div className="xo-scene xo-s-pw-em">
    <div className="xo-pw-ground" />
    <div className="xo-pw-panel" style={{ height: px(H) }} />
    <div className="xo-pw-tabs" style={{ left: px(GRID.x), width: px(GRID.w) }}>
      {Array.from({ length: TABS }, (_, i) => <span key={i} className="xo-pw-tab" data-on={i === 0} style={{ width: px(tw) }}><span className="xo-pw-dot" /></span>)}</div>
    <div className="xo-pw-cells" style={{ left: px(GRID.x), top: px(GRID.y), '--n': n, '--cw': px(cw), '--rh': px(rh) } as CSSProperties}>
      {Array.from({ length: n * ROWS }, (_, i) => <span key={i} className="xo-pw-cell"><span className="xo-pw-emoji" style={{ width: px(d), height: px(d) }} /></span>)}</div>
    <div className="xo-pw-guide" style={{ left: px(GRID.x), top: px(GRID.y), width: px(cw), height: px(rh) }} />
    <Spot label="Emoji cell size" at={pt(GRID.x + cw, GRID.y + rh / 2)} a={cell} />
    <Spot label="Emoji row height" at={pt(GRID.x + cw / 2, GRID.y + rh)} a={row} />
    <Spot label="Emoji size" at={pt(GRID.x + cw / 2 + d / 2, GRID.y + rh / 2 + d / 2)} a={em} />
    <Spot label="Tab minimum width" at={pt(GRID.x + tw, 31)} a={tab} />
    <Spot label="Panel extra height" at={['50%', px(H)]} a={extra} />
    <Pin at={pt(GRID.x + cw + 14, GRID.y + rh / 2 - 8)}><Readout f="emoji_grid_cell_size" pre="cell" /><span data-tip="0 lets the phone choose."><Readout f="emoji_grid_columns" pre="columns" /></span></Pin>
    <Pin at={pt(GRID.x + cw / 2 + 14, GRID.y + rh + 8)}><Readout f="emoji_grid_row_height" pre="row" /></Pin>
    <Pin at={pt(GRID.x + tw + 14, 22)}><Readout f="emoji_tab_min_width" pre="tab width" /></Pin>
    <Pin at={pt(GRID.x + 57, 44)}><Readout f="emoji_grid_emoji_size" pre="emoji" /></Pin>
    <Pin at={pt(312, H - 12)}><Readout f="emoji_panel_extra_height_dp" pre="extra height" /></Pin>
  </div>;
}
