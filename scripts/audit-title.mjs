// file: scripts/audit-title.mjs
// Runs inside the audited page, on every sweep: no element carries a title attribute, the browser tooltip the help layer replaced with data-tip.
// An SVG <title> element is not an attribute and does not count. `n['title checks']` counts the elements examined, so an empty run fails like the other checks.
export const titleCheck = (where, n) => {
  const all = [...document.querySelectorAll('*')], name = el => el.tagName.toLowerCase() + [...el.classList].map(c => `.${c}`).join('');
  n['title checks'] += all.length;
  return all.filter(el => el.hasAttribute('title')).map(el => `${where}: ${name(el)} has a title attribute. Use data-tip, which the help layer shows as a quick label.`);
};
