// The one delegated set of listeners behind quick labels and rich help. It knows no control: data-help, data-tip, data-keys, data-secret and aria-label say it all.
import { useEffect } from 'react';
import { visible } from '../../lib/helpplace';
import { useHelp } from '../../lib/helpstate';
import { describe, type Target } from '../../lib/helptarget';
import { hooks } from '../../lib/shortcuts';
import { HelpPanels } from './HelpPanels';
import { HelpPopover } from './HelpPopover';
import { HelpTip } from './HelpTip';

const CONTROL = '[data-help],[data-tip],button,a[href],input,select,textarea';
const OWN = '.xo-help-pop,.xo-help-tip,.xo-help-win', CLOSE_MS = 200;
type Hit = { el: HTMLElement; box: HTMLElement; id?: string; line: string };

function valueOf(el: HTMLElement): Target['value'] {
  if (el instanceof HTMLInputElement) return el.type === 'checkbox' ? el.checked : /^(radio|button|submit|reset|file|image)$/.test(el.type) ? undefined : el.value;
  if (el instanceof HTMLSelectElement) return el.selectedOptions[0]?.text;
  if (el instanceof HTMLTextAreaElement) return el.value;
}

export function hitOf(t: unknown): Hit | null {
  const el = t instanceof Element ? t.closest<HTMLElement>(CONTROL) : null;
  if (!el || el.closest(OWN)) return null;
  const box = el.closest<HTMLElement>('[data-help]') ?? el, id = box.dataset.help;
  const secret = !!el.closest('[data-secret]') || (el instanceof HTMLInputElement && el.type === 'password');
  const { line } = describe({ help: id, tip: el.dataset.tip, aria: el.getAttribute('aria-label') ?? undefined, text: el.textContent ?? undefined, value: valueOf(el), keys: el.dataset.keys, secret });
  return line ? { el, box, id, line } : null;
}

const rectOf = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };

export function HelpLayer() {
  const open = useHelp(s => s.open);
  useEffect(() => {
    const st = () => useHelp.getState(), inside = (t: unknown) => t instanceof Element && !!t.closest(OWN);
    let cur: Hit | null = null, under: Hit | null = null, timers: number[] = [], closer = 0, keyboard = false;
    const stop = () => { timers.forEach(clearTimeout); timers = []; clearTimeout(closer); };
    const close = () => { stop(); cur?.el.removeAttribute('aria-describedby'); st().show(null); cur = null; };
    const show = (h: Hit, stage: 'label' | 'rich') => {
      cur = h; st().show({ id: h.id, text: h.line, anchor: rectOf(stage === 'rich' ? h.box : h.el), stage });
      if (stage === 'label') h.el.setAttribute('aria-describedby', 'xo-help-tip'); else h.el.removeAttribute('aria-describedby');
    };
    // A scroll moves the control, not the help: pending timers stand, an open box follows, and it closes only once the control is off screen.
    const follow = () => {
      const o = st().open;
      if (!cur || !o) return;
      const a = rectOf(o.stage === 'rich' ? cur.box : cur.el);
      if (visible(a, { x: 0, y: 0, w: innerWidth, h: innerHeight })) st().show({ ...o, anchor: a }); else close();
    };
    // A pinned panel in Follow mode takes the help instead of a popover; the quick label still shows.
    const deep = (h: Hit) => show(h, h.id && !st().route(h.id) ? 'rich' : 'label');
    const rich = (h: Hit | null) => { if (!h) return; stop(); deep(h); };
    const hover = (h: Hit) => {
      close(); cur = h;
      timers = [setTimeout(() => st().hover && show(h, 'label'), st().labelDelay), ...(h.id ? [setTimeout(() => st().hover && deep(h), st().richDelay)] : [])];
    };

    const over = (e: PointerEvent) => {
      if (e.buttons) return;
      if (inside(e.target)) return void clearTimeout(closer);
      under = hitOf(e.target);
      if (under && under.el === cur?.el) clearTimeout(closer); else if (under && st().hover) hover(under);
    };
    const out = (e: PointerEvent) => {
      const to = e.relatedTarget;
      if (!to) under = null;
      if (!cur || inside(to) || (to instanceof Node && cur.el.contains(to))) return;
      clearTimeout(closer); closer = setTimeout(close, CLOSE_MS);
    };
    const focus = (e: FocusEvent) => {
      const h = keyboard && e.target instanceof Element && e.target.matches(':focus-visible') ? hitOf(e.target) : null;
      if (!h) return;
      close(); cur = h; timers = [setTimeout(() => show(h, 'label'), st().labelDelay)];
    };
    const down = (e: PointerEvent) => {
      keyboard = false;
      if (e.button === 1) { e.preventDefault(); rich(hitOf(e.target)); } else if (e.button === 0 && !inside(e.target)) close();
    };
    const middle = (e: MouseEvent) => { if (e.button === 1) e.preventDefault(); };
    const alt = (e: MouseEvent) => { const h = e.altKey ? hitOf(e.target) : null; if (!h) return; e.preventDefault(); e.stopPropagation(); rich(h); };
    const key = (e: KeyboardEvent) => {
      keyboard = true;
      if (e.key !== 'Escape' || !st().open || (e.target instanceof Element && e.target.closest('[data-read-open]'))) return;
      e.preventDefault(); e.stopPropagation(); close();
    };
    hooks.help = () => rich(under ?? hitOf(document.activeElement));

    const ac = new AbortController(), { signal } = ac, cap = { capture: true, signal };
    addEventListener('pointerover', over, { signal }); addEventListener('pointerout', out, { signal });
    addEventListener('focusin', focus, { signal }); addEventListener('focusout', e => { if (cur?.el === e.target && !inside(e.relatedTarget)) close(); }, { signal });   // focus moving into the help itself keeps it open
    addEventListener('pointerdown', down, { signal }); addEventListener('mousedown', middle, { signal }); addEventListener('auxclick', middle, { signal });
    addEventListener('click', alt, cap); addEventListener('keydown', key, cap);
    addEventListener('scroll', e => { if (!inside(e.target)) follow(); }, cap); addEventListener('resize', () => { close(); st().refit(); }, { signal });
    return () => { ac.abort(); hooks.help = () => {}; close(); };
  }, []);

  return <>
    <HelpPanels />
    {open?.stage === 'label' ? <HelpTip key={open.text} text={open.text} anchor={open.anchor} /> : open?.id ? <HelpPopover key={open.id} id={open.id} anchor={open.anchor} /> : null}
  </>;
}
