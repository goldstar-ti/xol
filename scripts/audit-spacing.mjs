// file: scripts/audit-spacing.mjs
// Page-side check, serialised into the audit probe, so it must not use imports or outer names.
// Enforces the spacing contract in docs/AUDIT.md: no child margins in a stack, equal rows in a list, equal widths in a button group, one control height.
export function spacingCheck(where, n) {
  const out = [], q = (s, r = document) => [...r.querySelectorAll(s)].filter(e => e.getBoundingClientRect().width);
  const name = el => el.tagName.toLowerCase() + [...el.classList].map(c => `.${c}`).join('');
  for (const stack of q('.xo-pane, .xo-block, .xo-list, .xo-widget-body, .xo-fill'))
    for (const c of [...stack.children].filter(c => c.getBoundingClientRect().width)) {
      const cs = getComputedStyle(c);
      n['stack margins']++;
      if (cs.marginTop !== '0px' || cs.marginBottom !== '0px') out.push(`${where}: ${name(c)} in ${name(stack)} has a vertical margin (${cs.marginTop} ${cs.marginBottom}), so the stack's gap is not the only space`);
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
