import { fitSize } from '../lib/canvas';
import { keepWidth } from '../lib/fitsize';

// Lays the card out at its content's own height for each probe width, then restores every style it touched.
// A scaled preview (.xo-phone-view) keeps the card's width, and its frame is as tall as the docked content, not the whole phone.
export function measureFit(card: HTMLElement, lo: number, hi: number, room: number, minH: number) {
  const body = card.querySelector<HTMLElement>(':scope > .xo-widget-body')!;
  const scaled = !!card.querySelector('.xo-phone-view');
  if (scaled) lo = hi = keepWidth(card.offsetWidth);
  const views = [...card.querySelectorAll<HTMLElement>('.xo-phone-view')].map(v => ({ v, top: v.scrollTop }));
  const frames = [...card.querySelectorAll<HTMLElement>('.xo-phone')].map(f => ({ f, h: f.style.height }));
  const was = { w: card.style.width, h: card.style.height, f: body.style.flex };
  const clip = [card, ...card.querySelectorAll<HTMLElement>('*')].filter(e => getComputedStyle(e).overflowX !== 'visible');
  if (scaled) for (const { f } of frames) f.style.height = `${f.querySelector<HTMLElement>('.xo-dock')!.offsetHeight}px`;
  card.style.height = 'auto'; body.style.flex = 'none';
  const size = fitSize(w => {
    card.style.width = `${w}px`;
    return { h: card.offsetHeight, cut: clip.filter(e => e.scrollWidth > e.clientWidth + 1).length };
  }, lo, hi, room, minH);
  card.style.width = was.w; card.style.height = was.h; body.style.flex = was.f;
  for (const { f, h } of frames) f.style.height = h;
  for (const { v, top } of views) v.scrollTop = top;
  return size;
}
