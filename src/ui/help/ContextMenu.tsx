// The one context menu: right click, the ContextMenu key or Shift F10 opens it at the pointer, with the control's help beside it (none while a help panel is pinned).
import { useEffect, useRef, useState } from 'react';
import { useCanvas } from '../../lib/canvas';
import { menuFor, next, type Item, type Target } from '../../lib/ctxmenu';
import { toApp } from '../../lib/display';
import { fieldOf } from '../../lib/help';
import type { Rect } from '../../lib/helpplace';
import { useHelp } from '../../lib/helpstate';
import { read, reset } from '../../lib/preview';
import { hooks } from '../../lib/shortcuts';
import { cur, useStore } from '../../lib/store';
import type { Hit } from './HelpLayer';
import { Floating, GAP } from './HelpTip';

type Menu = { groups: Item[][]; at: Rect; el: HTMLElement; hit: Hit | null; t: Target };
const PIN = { w: 480, h: 360 }, NOT_TEXT = /^(number|checkbox|radio|range|color|file|button|submit|reset|image)$/;

const ACTIONS: Record<string, (m: Menu, byKey: boolean) => void> = {
  help: (m, byKey) => hooks.helpFor(m.el, undefined, byKey),
  pin: m => { const r = m.el.getBoundingClientRect(), h = useHelp.getState(); h.pin(m.t.id!, { x: toApp(r.right) + GAP, y: toApp(r.top), ...PIN }); h.refit(); },
  reset: m => { const s = useStore.getState(), ti = cur(s).ti; s.edit(d => reset(d, [m.t.field!], { theme: d.themes[ti] })); },
  copy: m => void navigator.clipboard.writeText(m.t.field!).catch(() => {}),
  hide: m => useCanvas.getState().hide(m.t.card!.id),
  advice: m => useHelp.getState().hideAdvice(m.t.card!.id),
  tidy: () => hooks.tidy(), wizards: () => hooks.wizards(), sheet: () => hooks.sheet(),
  undo: () => useStore.getState().undo(), redo: () => useStore.getState().redo(),
  hover: m => useHelp.getState().setHover(!m.t.hover),
};

// The browser's own menu stays for text, selects, editable text, help windows and dialogs.
const native = (t: Element) => (t instanceof HTMLInputElement && !NOT_TEXT.test(t.type)) || !!t.closest('textarea,select,[contenteditable]:not([contenteditable="false"]),.xo-help-win,dialog');
const corner = (el: Element): Rect => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.bottom, w: 0, h: 0 }; };
const nameOf = (h: Hit) => (h.box.dataset.tip ?? h.el.dataset.tip ?? h.el.getAttribute('aria-label') ?? h.el.textContent ?? h.line).replace(/\s+/g, ' ').trim().slice(0, 48) || h.line;

function describeTarget(t: Element, hit: Hit | null): Target {
  const s = useStore.getState(), help = useHelp.getState(), card = t.closest<HTMLElement>('[data-card]'), id = hit?.id;
  const field = id && /^(setting|theme):/.test(id) ? fieldOf(id) : undefined;
  return {
    id, name: hit ? nameOf(hit) : '', field, yours: !!field && !!s.doc && read(s.doc, field, { theme: cur(s).theme }).from === 'yours',
    card: card ? { id: card.dataset.card!, title: card.querySelector('h2')?.textContent ?? '', advice: !!card.querySelector(':scope > .xo-advice') } : undefined,
    canUndo: s.past.length > 0, canRedo: s.future.length > 0, hover: help.hover, pinned: help.panels.length > 0, clipboard: !!navigator.clipboard,
  };
}

export function ContextMenu({ hitOf }: { hitOf(t: unknown): Hit | null }) {
  const [m, setM] = useState<Menu | null>(null), now = useRef<Menu | null>(null);
  const set = (v: Menu | null) => { now.current = v; setM(v); };
  const run = (id: string, byKey = false) => { const was = now.current; if (!was) return; set(null); if (was.el.isConnected) was.el.focus({ preventScroll: true }); ACTIONS[id]?.(was, byKey); };

  useEffect(() => {
    const items = () => [...document.querySelectorAll<HTMLElement>('#xo-ctx [role="menuitem"]')];
    const shut = (back = false) => { const was = now.current; if (!was) return; set(null); if (back && was.el.isConnected) was.el.focus({ preventScroll: true }); };
    // Only a scroll that moves the control closes the menu: the positions of its ancestors are taken as it opens.
    const shelf = new Map<Element, [number, number]>();
    const take = (t: Element) => { shelf.clear(); for (let e: Element | null = t; e; e = e.parentElement) shelf.set(e, [e.scrollTop, e.scrollLeft]); };
    const show = (t: Element, at: Rect) => {
      const hit = hitOf(t), info = describeTarget(t, hit);
      if (!hit && !info.card) return false;
      take(t);
      set({ groups: menuFor(info), at, el: hit?.el ?? (t as HTMLElement), hit, t: info });
      return true;
    };
    const context = (e: MouseEvent) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest('#xo-ctx')) return void e.preventDefault();
      const keyboard = e.button !== 2 || (!e.clientX && !e.clientY);
      if ((!keyboard && e.shiftKey) || native(t)) return;
      if (show(t, keyboard ? corner(t) : { x: e.clientX, y: e.clientY, w: 0, h: 0 })) e.preventDefault();
    };
    const key = (e: KeyboardEvent) => {
      const t = e.target;
      if (!now.current) {
        if ((e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) && t instanceof Element && !native(t) && show(t, corner(t))) { e.preventDefault(); e.stopImmediatePropagation(); }
        return;
      }
      const all = items(), at = all.indexOf(document.activeElement as HTMLElement), flat = now.current.groups.flat();
      const to = e.key === 'ArrowDown' ? next(flat, at, 1) : e.key === 'ArrowUp' ? next(flat, at, -1) : e.key === 'Home' ? next(flat, -1, 1) : e.key === 'End' ? next(flat, flat.length, -1) : -1;
      if (to >= 0) all[to]?.focus({ preventScroll: true });
      else if (e.key === 'Enter' || e.key === ' ') { if (at >= 0 && !flat[at].disabled) run(flat[at].id, true); }
      else if (e.key === 'Escape') shut(true);
      else if (e.key === 'Tab') return shut();
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    const away = (e: Event) => { if (!(e.target instanceof Element && e.target.closest('#xo-ctx'))) shut(); };
    const moved = (e: Event) => {
      const el = e.target instanceof Element ? e.target : document.scrollingElement, was = el && shelf.get(el);
      if (was && (el.scrollTop !== was[0] || el.scrollLeft !== was[1])) shut();
    };
    const ac = new AbortController(), cap = { capture: true, signal: ac.signal };
    addEventListener('contextmenu', context, cap); addEventListener('keydown', key, cap);
    addEventListener('pointerdown', away, cap); addEventListener('scroll', moved, cap); addEventListener('resize', () => shut(), { signal: ac.signal });
    return () => ac.abort();
  }, [hitOf]);

  useEffect(() => {
    if (!m) return;
    const frame = requestAnimationFrame(() => {
      const box = document.getElementById('xo-ctx');
      if (!box) return;
      box.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled])')?.focus({ preventScroll: true });
      if (!m.hit || m.t.pinned) return;
      const r = box.getBoundingClientRect();
      hooks.helpFor(m.el, { x: r.x, y: r.y, w: r.width, h: r.height });
    });
    return () => cancelAnimationFrame(frame);
  }, [m]);

  if (!m) return null;
  return <Floating role="menu" id="xo-ctx" className="xo-ctx" anchor={m.at} aria-label="Context menu">
    {m.groups.map((g, gi) => <div key={gi} role="group" className="xo-ctx-group">
      {g.map(i => <div key={i.id} role="menuitem" tabIndex={-1} className="xo-ctx-item" aria-disabled={i.disabled ? true : undefined} data-tip={i.disabled}
        onPointerEnter={e => { if (!i.disabled) e.currentTarget.focus({ preventScroll: true }); }} onClick={() => { if (!i.disabled) run(i.id); }}>
        <span className="xo-ctx-label">{i.label}</span>{i.keys && <kbd className="xo-ctx-keys">{i.keys}</kbd>}{i.disabled && <small className="xo-ctx-why">{i.disabled}</small>}
      </div>)}
    </div>)}
  </Floating>;
}
