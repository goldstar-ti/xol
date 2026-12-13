// file: scripts/audit-contrast.mjs
// Page-side check, serialised into the audit probe, so it must not use imports or outer names.
// Returns a failure for each element of the app chrome whose own text is under 4.5:1 (3:1 when large) against the opaque background it sits on.
// The caller runs it once per colour mode. It skips what the open theme (a keyboard or a `.wb-key` mock, whose colours are theme variables) or a preview draws, inline colours, disabled controls and anything hidden.
export function contrastCheck(where, n) {
  const out = [], seen = new Set(), mode = document.documentElement.dataset.theme || 'light';
  const rgba = c => { const v = (c.match(/-?[\d.]+/g) ?? []).map(Number); return c.startsWith('color(') ? [v[0] * 255, v[1] * 255, v[2] * 255, v[3] ?? 1] : [v[0], v[1], v[2], v[3] ?? 1]; };
  const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const lum = ([r, g, b]) => [r, g, b].map(c => c / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const skip = '.xo-board, .wb-key, .xo-phone, .xo-scene, .xo-tw, :disabled, [aria-disabled="true"], [style*="color"], [style*="background"]';
  for (const el of document.body.querySelectorAll('*')) {
    const text = [...el.childNodes].filter(c => c.nodeType === 3).map(c => c.textContent).join('').trim();
    if (!text || el.closest(skip)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || !el.getClientRects().length) continue;
    const layers = [];   // translucent backgrounds from the element up to the first opaque one
    let bg = null, opacity = 1, blocked = false;
    for (let p = el; p; p = p.parentElement) {
      const s = getComputedStyle(p), c = rgba(s.backgroundColor);
      opacity *= Number(s.opacity);
      if (s.backgroundImage !== 'none') blocked = true;   // a gradient or picture has no single colour
      if (c[3] === 0) continue;
      if (c[3] === 1) { bg = c; break; }
      layers.push(c);
    }
    if (blocked) continue;
    bg = layers.reduceRight((under, c) => over(c, under), bg ?? [255, 255, 255, 1]);
    const fg = over([...rgba(cs.color).slice(0, 3), rgba(cs.color)[3] * opacity], bg);
    const size = parseFloat(cs.fontSize), large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700), min = large ? 3 : 4.5, r = ratio(fg, bg);
    n['contrast checks']++;
    const name = el.tagName.toLowerCase() + [...el.classList].map(c => `.${c}`).join(''), key = `${name} ${cs.color} ${cs.backgroundColor}`;
    if (r >= min || seen.has(key)) continue;
    seen.add(key);
    out.push(`${where}, ${mode} mode: ${name} "${text.slice(0, 30)}" is ${r.toFixed(2)}:1, needs ${min}:1 (text ${cs.color} on ${bg.slice(0, 3).map(Math.round).join(',')})`);
  }
  return out;
}
