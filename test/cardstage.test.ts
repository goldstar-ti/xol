import { afterEach, describe, expect, it, vi } from 'vitest';
import { holdStage } from '../src/ui/wizard/CardStage';

const bus = new Map<string, Set<() => void>>();
vi.stubGlobal('addEventListener', (t: string, f: () => void, cap?: boolean) => { expect(cap).toBe(true); (bus.get(t) ?? bus.set(t, new Set()).get(t)!).add(f); });
vi.stubGlobal('removeEventListener', (t: string, f: () => void, cap?: boolean) => { expect(cap).toBe(true); bus.get(t)?.delete(f); });
const fire = (t: string) => [...bus.get(t) ?? []].forEach(f => f());
const live = () => [...bus.values()].reduce((n, s) => n + s.size, 0);
afterEach(() => bus.clear());

describe('holdStage', () => {
  it('sets the factor, then resets it on pointerup, pointercancel, lostpointercapture and blur, removing every listener', () => {
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) {
      const set = vi.fn();
      holdStage(2, set);
      expect(set).toHaveBeenLastCalledWith(2);
      fire(ev);
      expect(set).toHaveBeenLastCalledWith(1);
      expect(live()).toBe(0);
    }
  });
  it('resets when the returned function runs, as on unmount', () => {
    const set = vi.fn();
    holdStage(1.5, set)();
    expect(set).toHaveBeenLastCalledWith(1);
    expect(live()).toBe(0);
  });
});
