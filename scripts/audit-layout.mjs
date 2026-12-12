// file: scripts/audit-layout.mjs
// Page-side check, serialised into the audit probe, so it must not use imports or outer names.
// Returns the layout failures visible on the current screen: variantless buttons, a misaligned ghost label, sideways overflow, including content clipped by an overflow:hidden box, and a preview scene squeezed below its height or cut off by its card.
export function layoutCheck(where, ghostOk, n) {
  const out = [], de = document.documentElement;
  const name = el => el.tagName.toLowerCase() + [...el.classList].map(c => `.${c}`).join('');
  const variant = /\bng-btn-(primary|quiet|danger|secondary|link|subtle)\b/;
  for (const b of document.querySelectorAll('.ng-btn')) {
    n['button variants']++;
    if (variant.test(b.className)) continue;
    if (!ghostOk.some(s => b.closest(s))) out.push(`${where}: ${name(b)} "${b.textContent.trim()}" has no variant`);
    const r = b.getBoundingClientRect(), p = b.parentElement, cs = getComputedStyle(p), text = document.createRange();
    if (!r.width || b.previousElementSibling) continue;
    text.selectNodeContents(b);
    const edge = p.getBoundingClientRect().left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), off = text.getBoundingClientRect().left - edge;
    if (Math.abs(off) > 1) out.push(`${where}: ghost "${b.textContent.trim()}" label is ${off.toFixed(1)}px off its container edge`);
  }
  const grab = /^(grab|grabbing|move|[a-z]+-resize)$/;
  for (const e of document.body.querySelectorAll('*')) {   // cursor inherits, so judge only the element that sets it; the keys on the board are moved by the board's own arrow keys
    const c = getComputedStyle(e).cursor;
    if (!grab.test(c) || e.closest('.xo-board') || (e.parentElement && getComputedStyle(e.parentElement).cursor === c)) continue;
    n['drag handles']++;
    if (e.tagName !== 'BUTTON' || !e.getAttribute('aria-label')) out.push(`${where}: ${name(e)} has cursor ${c} but is not a button with an aria-label, so the keyboard cannot use it`);
  }
  for (const e of document.body.querySelectorAll('*')) {
    if (!/hidden|clip/.test(getComputedStyle(e).overflowX) || e.scrollWidth <= e.clientWidth + 1) continue;
    out.push(`${where}: ${name(e)} clips content sideways (${e.scrollWidth} > ${e.clientWidth})`);
  }
  const canvas = document.querySelector('.xo-canvas'), stage = canvas?.parentElement;   // a stray rule once shrank the canvas to its 32 px of padding, clipping every card
  if (canvas && Math.abs(canvas.getBoundingClientRect().width - stage.getBoundingClientRect().width) > 1) out.push(`${where}: the card canvas is ${Math.round(canvas.getBoundingClientRect().width)}px wide in a ${Math.round(stage.getBoundingClientRect().width)}px stage`);
  // A preview scene draws to fixed coordinates in a box of fixed height. Squeezed by its card's flex body it clipped
  // handles, pins and captions with no scrollbar to show it; at the default size its card must also show all of it.
  for (const s of document.querySelectorAll('.xo-scene, .xo-tw')) {
    const want = parseFloat(getComputedStyle(s).getPropertyValue(s.matches('.xo-tw') ? '--xo-tw-h' : '--xo-scene-h')), got = s.getBoundingClientRect().height, card = s.closest('.xo-widget');
    const title = card?.querySelector('h2')?.textContent;
    n['scene heights']++;
    if (Math.abs(got - want) > 0.5) out.push(`${where}: ${name(s)} in "${title}" is ${got}px tall, not its ${want}px`);
    const body = s.parentElement;
    if (body?.matches('.xo-widget-body') && body.scrollHeight > body.clientHeight + 1) out.push(`${where}: card "${title}" is ${body.scrollHeight - body.clientHeight}px too short for its preview at its size; set its height in src/lib/arrangement.json or the registry`);
  }
  for (const w of document.querySelectorAll('.xo-widget')) if (w.offsetLeft < 0) out.push(`${where}: card "${w.querySelector('h2')?.textContent}" starts ${-w.offsetLeft}px left of the canvas, so its move grip is out of reach`);
  if (de.scrollWidth > de.clientWidth) {
    const wide = [...document.body.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > de.clientWidth + 1).slice(0, 3).map(name);
    out.push(`${where}: page scrolls sideways (${de.scrollWidth} > ${de.clientWidth}), past the edge: ${wide.join(', ')}`);
  }
  return out;
}

// Page-side and async: on the one screen, every zoom mode must stop changing the phone frame's size,
// and a fit mode must not make the frame wider than the room, which is what starts the resize loop.
export async function settleCheck(where, n) {
  const out = [], wait = ms => new Promise(r => setTimeout(r, ms));
  const kick = document.documentElement.animate([{ opacity: 1 }, { opacity: 0.99 }], { duration: 50, iterations: Infinity });   // keeps frames coming, which is when a ResizeObserver reports
  for (let i = 0; i < 40 && !document.querySelector('.xo-phone-view'); i++) await wait(50);
  const view = document.querySelector('.xo-phone-view'), widget = view?.closest('.xo-widget');
  if (!view || !widget) return kick.cancel(), [`${where}: no phone preview to check for flicker`];
  const saved = [widget.style.width, widget.style.height], zooms = [...view.previousElementSibling.querySelectorAll('button[aria-pressed]')];
  for (const [label, w, h] of [['saved size', ...saved], ['small size', '240px', '260px'], ['medium size', '520px', '620px']]) {
    widget.style.width = w; widget.style.height = h; await wait(600);
    for (const b of zooms) {
      b.click(); await wait(300);
      const sizes = [], c = getComputedStyle(view), fits = !/^Zoom/.test(b.textContent), room = () => view.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
      for (let same = 0, t = performance.now(); same < 8 && performance.now() - t < 8000;) {   // settled = 8 identical frames in a row; a resize loop changes every frame, a slow runner only lags
        await new Promise(requestAnimationFrame); const r = view.querySelector('.xo-phone').getBoundingClientRect(), s = `${r.width.toFixed(1)}x${r.height.toFixed(1)}`;
        same = s === sizes.at(-1) ? same + 1 : 1; sizes.push(s); if (sizes.length > 8) sizes.shift();
      }
      n['settle samples'] += sizes.length;
      if (new Set(sizes).size > 1) out.push(`${where}: preview flickers in "${b.textContent}" at the ${label}: ${[...new Set(sizes)].join(', ')}`);
      if (fits && parseFloat(sizes[0]) > room() + 0.5) out.push(`${where}: "${b.textContent}" frame is ${sizes[0].split('x')[0]}px wide in ${room()}px of room at the ${label}, so a scrollbar can start a resize loop (view ${view.clientWidth}x${view.clientHeight}, widget ${widget.style.width} ${widget.offsetWidth}x${widget.offsetHeight})`);
    }
  }
  widget.style.width = saved[0]; widget.style.height = saved[1]; zooms[0].click(); kick.cancel();
  return out;
}
