// The a key and the Help group's Ask button: the Ask tab of the newest pinned panel, or a new panel pinned on it.
import { useHelp } from './helpstate';

const PANEL_ID = 'card:manual';
export function openAsk() {
  const h = useHelp.getState(), p = h.panels[h.panels.length - 1];
  if (p) h.setTab(p.key, 'ask');
  else { h.pin(PANEL_ID, { x: 80, y: 80, w: 720, h: 600 }, 'ask'); h.refit(); }
}
