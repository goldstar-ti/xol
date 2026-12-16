import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mem = new Map<string, string>();
const fresh = async (stored?: string) => {
  mem.clear(); if (stored !== undefined) mem.set('wmks.display', stored);
  (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  vi.resetModules(); return import('../src/lib/display');
};
beforeEach(() => { mem.clear(); });

describe('display zoom and text', () => {
  it('stops at 0.5 and 3', async () => {
    const { useDisplay } = await fresh();
    for (let i = 0; i < 60; i++) useDisplay.getState().by('zoom', -1);
    expect(useDisplay.getState().zoom).toBe(0.5);
    for (let i = 0; i < 80; i++) useDisplay.getState().by('zoom', 1);
    expect(useDisplay.getState().zoom).toBe(3);
  });
  it('reaches 0.5 in ten steps out and 3 in forty steps in, with no drift', async () => {
    const { useDisplay } = await fresh();
    for (let i = 0; i < 10; i++) useDisplay.getState().by('zoom', -1);
    expect(useDisplay.getState().zoom).toBe(0.5);
    useDisplay.getState().reset('zoom');
    for (let i = 0; i < 40; i++) useDisplay.getState().by('zoom', 1);
    expect(useDisplay.getState().zoom).toBe(3);
  });
  it('keeps text between 0.7 and 2 on the 0.05 grid', async () => {
    const { useDisplay } = await fresh();
    for (let i = 0; i < 50; i++) { useDisplay.getState().by('text', -1); expect(Math.round(useDisplay.getState().text * 100) % 5).toBe(0); }
    expect(useDisplay.getState().text).toBe(0.7);
    for (let i = 0; i < 50; i++) useDisplay.getState().by('text', 1);
    expect(useDisplay.getState().text).toBe(2);
  });
  it('persists across a reload', async () => {
    const a = await fresh(); a.useDisplay.getState().by('zoom', -1); a.useDisplay.getState().by('text', 1);
    vi.resetModules(); const b = await import('../src/lib/display');
    expect(b.useDisplay.getState()).toMatchObject({ zoom: 0.95, text: 1.05 });
  });
  it('reads a corrupt value as 1 and snaps an off-grid one', async () => {
    expect((await fresh('{nope')).load()).toEqual({ zoom: 1, text: 1 });
    expect((await fresh('{"zoom":"big","text":null}')).load()).toEqual({ zoom: 1, text: 1 });
    expect((await fresh('{"zoom":1.23,"text":9}')).load()).toEqual({ zoom: 1.25, text: 2 });
  });
  it('converts client distances to app px by the zoom', async () => {
    const { useDisplay, toApp } = await fresh();
    for (let i = 0; i < 10; i++) useDisplay.getState().by('zoom', -1);
    expect(toApp(100)).toBe(200);
  });
  it('divides by a stage factor while one is set, and by 1 once reset', async () => {
    const { toApp, withStage } = await fresh();
    withStage(0.5); expect(toApp(40)).toBe(80);
    withStage(2); expect(toApp(40)).toBe(20);
    withStage(1); expect(toApp(40)).toBe(40);
  });
  it('divides every pointer delta by the zoom', () => {
    expect(readFileSync('src/ui/wb.tsx', 'utf8')).toMatch(/onDrag\(toApp\(e\.clientX - last\.current\[0\]\), toApp\(e\.clientY - last\.current\[1\]\)\)/);
    expect(readFileSync('src/ui/Canvas.tsx', 'utf8')).toMatch(/toApp\(e\.clientX - d\.px\), toApp\(e\.clientY - d\.py\)/);
  });
  // LongPress and SortList compare a client position with client rects (getBoundingClientRect), so both sides are in the same px and need no zoom.
  it('has every file that reads clientX or clientY use toApp, or be listed with a reason', () => {
    const SAME_SPACE = ['src/ui/widgets/LongPress.tsx', 'src/ui/SortList.tsx'];
    const reads = readdirSync('src', { recursive: true }).map(f => `src/${String(f)}`).filter(f => /\.tsx?$/.test(f) && /client[XY]/.test(readFileSync(f, 'utf8')));
    expect(reads.length).toBeGreaterThan(6);
    expect(reads.filter(f => !SAME_SPACE.includes(f) && !/\btoApp\(/.test(readFileSync(f, 'utf8')))).toEqual([]);
    for (const f of SAME_SPACE) expect(readFileSync(f, 'utf8')).toMatch(/getBoundingClientRect/);
  });
});
