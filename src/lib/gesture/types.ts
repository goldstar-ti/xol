// The phone's rules for one key as a pure machine. Positions are key-relative dp (the key's top-left is 0, 0); time is passed in.
import type { Key, Obj } from '../types';

export type Shift = 'off' | 'on' | 'lock';
export type Pt = { x: number; y: number };
export type Rect = { l: number; t: number; r: number; b: number };
export type Item = { label: string; text?: string; action?: Obj };
export type Hold = { cell: Rect; origin: Pt; rects: Rect[]; anchor: Pt | null; steering: boolean; aim: Pt | null; selected: number };
export type Cfg = { key: Key; delayMs: number; steerDp: number; slopDp: number; w: number; h: number; columns: number };

export type Ev = { k: 'down' | 'move'; x: number; y: number; t: number } | { k: 'up' | 'tick'; t: number } | { k: 'cancel' };
export type Out =
  | { k: 'type'; text: string }
  | { k: 'shift'; state: Shift }
  | { k: 'popup'; open: boolean; items: Item[]; selected: number; rects: Rect[] }
  | { k: 'action'; type: string; extras: Obj }
  | { k: 'rule'; id: string };

export type State = { cfg: Cfg; shift: Shift; phase: 'idle' | 'down' | 'popup'; t0: number; at: Pt; hold: Hold | null; items: Item[] };
export type Result = { state: State; out: Out[] };
