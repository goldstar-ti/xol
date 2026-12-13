// Where a key with `multitap` is in its cycle, ported from MultitapCycle.kt (core/input) and MultitapCycleTest.kt. Pure: the caller owns the text.
import type { Key } from '../types';
import type { Run } from './types';

export const NO_RUN: Run = { key: null, at: 0, step: 0 };
export type Tap = { run: Run; text: string; replaces: string | null };

// The key's own text, then each entry of its cycle.
export const cycleOf = (key: Key): string[] => [key.output ?? key.label ?? '', ...(key.multitap ?? [])];
// A run is open while the pause since the last tap has not passed the timeout.
export const isLive = (run: Run, now: number, timeoutMs: number) => run.key != null && now - run.at >= 0 && now - run.at <= timeoutMs;

// Begins again at the key's own text, whatever came before.
export const restart = (key: Key, now: number): Tap => ({ run: { key, at: now, step: 0 }, text: cycleOf(key)[0], replaces: null });

// A tap of `key`: the next entry of a live run of the same key, replacing the last, else the key's own text. A key with no cycle never opens a run.
export function press(run: Run, key: Key, now: number, timeoutMs: number): Tap {
  const cycle = cycleOf(key);
  if (cycle.length < 2) return { run: NO_RUN, text: cycle[0], replaces: null };
  if (!isLive(run, now, timeoutMs) || JSON.stringify(run.key) !== JSON.stringify(key)) return restart(key, now);
  const step = (run.step + 1) % cycle.length;
  return { run: { key, at: now, step }, text: cycle[step], replaces: cycle[run.step % cycle.length] };
}
