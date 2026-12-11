// file: scripts/audit-layout.mjs
// Page-side check, serialised into the audit probe, so it must not use imports or outer names.
// Returns the layout failures visible on the current screen: variantless buttons, a misaligned ghost label, sideways overflow, including content clipped by an overflow:hidden box.
export function layoutCheck(where, ghostOk) {
  const out = [], de = document.documentElement;
  const name = el => el.tagName.toLowerCase() + [...el.classList].map(c => `.${c}`).join('');
  const variant = /\bng-btn-(primary|quiet|danger|secondary|link|subtle)\b/;
  for (const b of document.querySelectorAll('.ng-btn')) {
    if (variant.test(b.className)) continue;
    if (!ghostOk.some(s => b.closest(s))) out.push(`${where}: ${name(b)} "${b.textContent.trim()}" has no variant`);
    const r = b.getBoundingClientRect(), p = b.parentElement, cs = getComputedStyle(p), text = document.createRange();
    if (!r.width || b.previousElementSibling) continue;
    text.selectNodeContents(b);
    const edge = p.getBoundingClientRect().left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), off = text.getBoundingClientRect().left - edge;
    if (Math.abs(off) > 1) out.push(`${where}: ghost "${b.textContent.trim()}" label is ${off.toFixed(1)}px off its container edge`);
  }
  for (const e of document.body.querySelectorAll('*')) {
    if (!/hidden|clip/.test(getComputedStyle(e).overflowX) || e.scrollWidth <= e.clientWidth + 1) continue;
    out.push(`${where}: ${name(e)} clips content sideways (${e.scrollWidth} > ${e.clientWidth})`);
  }
  if (de.scrollWidth > de.clientWidth) {
    const wide = [...document.body.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > de.clientWidth + 1).slice(0, 3).map(name);
    out.push(`${where}: page scrolls sideways (${de.scrollWidth} > ${de.clientWidth}), past the edge: ${wide.join(', ')}`);
  }
  return out;
}
