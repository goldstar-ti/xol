import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error a plain script with no types
import { contrastCheck } from '../scripts/audit-contrast.mjs';

type Fake = { tag: string; cls: string[]; text: string; style: Record<string, string>; attrs?: string; kids: Fake[]; parent?: Fake; disabled?: boolean };
const el = (tag: string, text: string, style: Record<string, string>, cls: string[] = [], extra: Partial<Fake> = {}): Fake => ({ tag, cls, text, style, kids: [], ...extra });
const adopt = (p: Fake, ...k: Fake[]) => { k.forEach(c => { c.parent = p; p.kids.push(c); }); return p; };
const all = (n: Fake): Fake[] => n.kids.flatMap(k => [k, ...all(k)]);
const matches = (e: Fake, sel: string) => sel.split(',').map(s => s.trim()).some(s => (s.startsWith('.') ? e.cls.includes(s.slice(1)) : s === ':disabled' ? !!e.disabled : s.startsWith('[style*=') ? (e.attrs ?? '').includes(s.match(/"(.+)"/)![1]) : false));
type W = { __e: Fake; parentElement: W | null };
const wrap = (e: Fake): W & Record<string, unknown> => ({
  tagName: e.tag.toUpperCase(), classList: e.cls, parentElement: e.parent ? wrap(e.parent) : null, __e: e, getClientRects: () => [1],
  childNodes: e.text ? [{ nodeType: 3, textContent: e.text }] : [], closest(sel: string) { for (let p: Fake | undefined = e; p; p = p.parent) if (matches(p, sel)) return wrap(p); return null; },
  querySelectorAll: () => all(e).map(wrap),
});
const base = { backgroundImage: 'none', opacity: '1', visibility: 'visible', fontSize: '13px', fontWeight: '400', backgroundColor: 'rgba(0, 0, 0, 0)', color: 'rgb(0, 0, 0)' };
const run = (root: Fake, theme?: string) => {
  const g = globalThis as Record<string, unknown>, n = { 'contrast checks': 0 };
  g.document = { body: wrap(root), documentElement: { dataset: theme ? { theme } : {} } };
  g.getComputedStyle = (w: { __e: Fake }) => ({ ...base, ...w.__e.style });
  return { out: contrastCheck('start', n) as string[], n: n['contrast checks'] };
};
const page = (...k: Fake[]) => adopt(el('body', '', { backgroundColor: 'rgb(255, 255, 255)' }), ...k);
afterEach(() => { const g = globalThis as Record<string, unknown>; delete g.document; delete g.getComputedStyle; });

describe('contrastCheck', () => {
  it('passes dark text on white and counts it', () => {
    expect(run(page(el('p', 'Hello', { color: 'rgb(14, 26, 31)' }))).n).toBe(1);
    expect(run(page(el('p', 'Hello', { color: 'rgb(14, 26, 31)' }))).out).toEqual([]);
  });
  it('fails white text on aquamarine, naming the mode, element and ratio', () => {
    const tab = el('button', 'letters 34', { color: 'rgb(255, 255, 255)', backgroundColor: 'rgb(127, 255, 212)' }, ['xo-tab']);
    const { out } = run(page(tab), 'dark');
    expect(out).toHaveLength(1);
    expect(out[0]).toMatch(/^start, dark mode: button\.xo-tab "letters 34" is 1\.\d\d:1, needs 4\.5:1/);
  });
  it('takes the nearest opaque ancestor background and blends translucent layers over it', () => {
    const inner = el('span', 'x', { color: 'rgb(255, 255, 255)', backgroundColor: 'rgba(0, 0, 0, 0.5)' });
    expect(run(page(inner)).out).toHaveLength(1);   // white on 50% black over white is about 3.9:1
    expect(run(adopt(el('div', '', { backgroundColor: 'rgb(0, 0, 0)' }), el('span', 'x', { color: 'rgb(255, 255, 255)' }))).out).toEqual([]);
  });
  it('allows 3:1 for large bold text only', () => {
    const grey = { color: 'rgb(130, 130, 130)' };   // about 3.5:1 on white
    expect(run(page(el('h1', 'Big', { ...grey, fontSize: '20px', fontWeight: '700' }))).out).toEqual([]);
    expect(run(page(el('p', 'Small', { ...grey, fontSize: '20px', fontWeight: '400' }))).out).toHaveLength(1);
  });
  it('skips previews, the open theme, inline colours, disabled controls and gradients', () => {
    const bad = { color: 'rgb(255, 255, 255)' };
    const scene = adopt(el('div', '', {}, ['xo-scene']), el('p', 'in scene', bad));
    const key = adopt(el('span', '', {}, ['wb-key']), el('small', '!', bad));
    const inline = el('p', 'inline', bad, [], { attrs: 'color: red' });
    const off = el('button', 'off', bad, [], { disabled: true });
    const grad = el('p', 'grad', { ...bad, backgroundImage: 'linear-gradient(red, blue)' });
    expect(run(page(scene, key, inline, off, grad)).out).toEqual([]);
  });
});
