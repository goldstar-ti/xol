// file: scripts/audit-spacing.mjs
// Page-side check, serialised into the audit probe, so it must not use imports or outer names.
// Enforces the spacing contract in docs/AUDIT.md: the shell owns the space around its bands, no child margins in any stack,
// no two drawn boxes stacked flush, equal rows in a list, equal widths in a button group, one control height.
// `allow` holds the AUDIT.md exemptions: { margin: [child selectors], flush: [parent selectors] }.
export function spacingCheck(where, n, allow) {
  const out = [], q = (s, r = document) => [...r.querySelectorAll(s)].filter(e => e.getBoundingClientRect().width);
  const name = el => el.tagName.toLowerCase() + [...el.classList].map(c => `.${c}`).join('');
  const flow = el => [...el.children].filter(c => { const r = c.getBoundingClientRect(), p = getComputedStyle(c).position; return r.width && r.height && p !== 'absolute' && p !== 'fixed'; });
  const drawn = el => { const cs = getComputedStyle(el); return ['Top', 'Right', 'Bottom', 'Left'].some(s => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== 'none' && cs[`border${s}Color`] !== 'rgba(0, 0, 0, 0)') || cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.boxShadow !== 'none'; };   // a transparent border only reserves room
  // The shell (<main>) owns all space around and between its bands: they sit at its inset, the stage alone full bleed, and
  // are spaced by its gap only. The resume notice once sat 12 px under the top bar and flush on the drop area, because
  // each band brought its own margin or padding and the drop area brought none. A shell this check never sees fails too.
  const shells = q('.xo-shell');
  if (!shells.length) out.push(`${where}: no .xo-shell, so nothing owns the space between the page's bands`);
  for (const shell of shells) {
    const cs = getComputedStyle(shell), r = shell.getBoundingClientRect(), bands = flow(shell), gap = parseFloat(cs.rowGap);
    const edge = { left: r.left + parseFloat(cs.borderLeftWidth), right: r.right - parseFloat(cs.borderRightWidth) };
    const inset = { left: edge.left + parseFloat(cs.paddingLeft), right: edge.right - parseFloat(cs.paddingRight) };
    if (!(gap > 0)) out.push(`${where}: ${name(shell)} has no gap, so its bands touch`);
    bands.forEach((b, i) => {
      n['shell bands']++;
      const br = b.getBoundingClientRect(), bs = getComputedStyle(b), want = b.matches('.xo-stage') ? edge : inset;
      if (Math.abs(br.left - want.left) > 0.5 || Math.abs(br.right - want.right) > 0.5) out.push(`${where}: ${name(b)} spans ${Math.round(br.left)}-${Math.round(br.right)}, not the shell's ${b.matches('.xo-stage') ? 'full width' : 'inset'} ${Math.round(want.left)}-${Math.round(want.right)}`);
      if (!drawn(b) && (bs.paddingTop !== '0px' || bs.paddingBottom !== '0px')) out.push(`${where}: ${name(b)} draws nothing but has ${bs.paddingTop}/${bs.paddingBottom} block padding, space the shell's gap does not own`);
      const next = bands[i + 1]; if (!next) return;
      const d = next.getBoundingClientRect().top - br.bottom;
      if (Math.abs(d - gap) > 0.5) out.push(`${where}: ${name(b)} and ${name(next)} are ${d}px apart, not the shell's ${gap}px gap`);
    });
  }
  // Every flex column is a stack, whatever its class: a child's vertical margin is space the stack's gap does not own.
  for (const stack of q('body *')) {
    const cs = getComputedStyle(stack);
    if (!/flex/.test(cs.display) || !cs.flexDirection.startsWith('column')) continue;
    for (const c of flow(stack)) {
      const s = getComputedStyle(c);
      n['stack margins']++;
      if ((s.marginTop !== '0px' || s.marginBottom !== '0px') && !allow.margin.some(a => c.matches(a))) out.push(`${where}: ${name(c)} in ${name(stack)} has a vertical margin (${s.marginTop} ${s.marginBottom}), so the stack's gap is not the only space`);
    }
  }
  // Two drawn boxes (border, fill or shadow) stacked with no space between read as one fused box. Bands designed to
  // share an edge (list rows, keyboard stripes, toolbars over a table) are named under Allowed flush stacks in docs/AUDIT.md.
  for (const parent of q('body *')) {
    if (allow.flush.some(a => parent.matches(a))) continue;
    const kids = flow(parent);
    kids.forEach((c, i) => {
      const next = kids[i + 1]; if (!next) return;
      const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
      if (b.top < a.top + a.height / 2 || b.left >= a.right || a.left >= b.right) return;   // side by side, not stacked
      n['flush boxes']++;
      if (b.top - a.bottom < 1 && drawn(c) && drawn(next)) out.push(`${where}: ${name(c)} and ${name(next)} in ${name(parent)} are stacked flush (${(b.top - a.bottom).toFixed(1)}px apart), so they read as one box`);
    });
  }
  const lists = new Map();
  for (const r of q('.xo-row').filter(r => !r.querySelector('textarea'))) lists.set(r.parentElement, [...(lists.get(r.parentElement) ?? []), r]);
  for (const [list, rows] of lists) {
    n['equal rows']++;
    const h = rows.map(r => Math.round(r.getBoundingClientRect().height * 10) / 10);
    if (Math.max(...h) - Math.min(...h) > 1) out.push(`${where}: rows in ${name(list)} differ in height (${[...new Set(h)].join(', ')}): ${rows.map(r => r.textContent.trim().slice(0, 14)).join(' | ')}`);
  }
  for (const g of q('.xo-equal')) {
    n['equal widths']++;
    const w = [...g.children].map(c => Math.round(c.getBoundingClientRect().width * 10) / 10);
    if (Math.max(...w) - Math.min(...w) > 0.5) out.push(`${where}: buttons in ${name(g)} differ in width (${w.join(', ')}): ${g.textContent.trim().slice(0, 40)}`);
  }
  for (const box of q('.xo-widget-body, .xo-split')) {
    const hs = new Map();
    for (const c of q('.ng-btn, .ng-input:not(textarea), .ng-select', box).filter(c => !c.closest('.xo-board, .xo-key, .xo-phone'))) {
      const h = Math.round(c.getBoundingClientRect().height * 10) / 10;
      n['control heights']++;
      hs.set(h, [...(hs.get(h) ?? []), c.textContent.trim().slice(0, 14) || name(c)]);
    }
    if (hs.size > 1) out.push(`${where}: ${name(box)} holds controls of ${hs.size} heights: ${[...hs].map(([h, l]) => `${h}px (${l.slice(0, 3).join(', ')})`).join('; ')}`);
  }
  return out;
}
