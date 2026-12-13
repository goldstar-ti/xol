// The phone's rules for one key as a pure machine. Positions are key-relative dp (the key's top-left is 0, 0); time is passed in.
import type { Key, Obj } from '../types';

export type Shift = 'off' | 'on' | 'lock';
export type Pt = { x: number; y: number };
export type Stamp = Pt & { t: number };
export type Rect = { l: number; t: number; r: number; b: number };
export type Item = { label: string; text?: string; action?: Obj };
export type Hold = { cell: Rect; origin: Pt; rects: Rect[]; anchor: Pt | null; steering: boolean; aim: Pt | null; selected: number };
// Milliseconds: the wait before a hold repeats, then the gap between repeats of each kind of key (the phone's own defaults).
export type Rates = { start: number; delete: number; space: number; custom: number; edit: number };
export type Cfg = { key: Key; delayMs: number; steerDp: number; slopDp: number; w: number; h: number; columns: number; capsLockMs?: number; flickDp?: number; multitapMs?: number; rates?: Partial<Rates> };

export type Ev = { k: 'down' | 'move'; x: number; y: number; t: number } | { k: 'up' | 'tick'; t: number } | { k: 'cancel' } | { k: 'other' };
export type Out =
  | { k: 'type'; text: string; replaces?: string }
  | { k: 'shift'; state: Shift }
  | { k: 'popup'; open: boolean; items: Item[]; selected: number; rects: Rect[] }
  | { k: 'action'; type: string; extras: Obj }
  | { k: 'flick'; dir: string | null; returned: boolean }
  | { k: 'repeat'; n: number }
  | { k: 'multitap'; step: number; of: number }
  | { k: 'rule'; id: string };

// The farthest the finger has been from the down, and the arm it is pulling towards.
export type Flick = { dir: string | null; ext: Pt; extD: number; returned: boolean };
// A key pressed again and again: the first press at `next`, the second `gap` later, then every `ms`.
export type Rep = { key: Key; next: number; gap: number; ms: number; n: number; why: string };
export type Run = { key: Key | null; at: number; step: number };

export type State = {
  cfg: Cfg; shift: Shift; phase: 'idle' | 'down' | 'popup'; t0: number; at: Pt; hold: Hold | null; items: Item[];
  trail: Stamp[]; fl: Flick; rep: Rep | null; run: Run; ran: string; now: number; shiftAt: number | null;
};
export type Result = { state: State; out: Out[] };
