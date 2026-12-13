// The long press popup: its entries in the order the phone draws them, where each sits, and the hold that picks one.
import type { Key } from '../types';
import { moveTo, openHold } from './hold';
import { alternateRowSizes } from './rows';
import type { Cfg, Hold, Item, Rect } from './types';

// Characters, then the actions as one block: before them with actionAlternatesFirst, or at actionAlternatesAt (KeyboardLayout.kt, Key.alternateEntries).
export function popupItems(key: Key): Item[] {
  const chars: Item[] = (key.longPress ?? []).map(text => ({ label: text, text }));
  const acts: Item[] = (key.actionAlternates ?? []).map((a: any) => ({ label: a.label || a.action?.type || '', action: a.action }));
  const raw = key.actionAlternatesAt, at = Math.min(raw != null && raw >= 0 ? raw : key.actionAlternatesFirst ? 0 : chars.length, chars.length);
  return [...chars.slice(0, at), ...acts, ...chars.slice(at)];
}

// Rows stack above the key, the first row (holding the first entry) nearest it, the first entry over the key and the rest rightward.
export function popupRects(cfg: Cfg, count: number): Rect[] {
  const sizes = alternateRowSizes(Array(count).fill(cfg.w), cfg.columns, cfg.w * AUTO_ROW), rects: Rect[] = [];
  sizes.forEach((n, row) => { for (let c = 0; c < n; c++) rects.push({ l: c * cfg.w, t: -(row + 1) * cfg.h, r: (c + 1) * cfg.w, b: -row * cfg.h }); });
  return rects;
}
export const AUTO_ROW = 6;

export const openPopup = (cfg: Cfg, items: Item[]): Hold =>
  openHold({ l: 0, t: 0, r: cfg.w, b: cfg.h }, { x: 0, y: 0 }, popupRects(cfg, items.length));

export const slide = (h: Hold, p: { x: number; y: number }, cfg: Cfg) => moveTo(h, p, cfg.slopDp, cfg.steerDp);
