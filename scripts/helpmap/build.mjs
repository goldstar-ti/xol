// file: scripts/helpmap/build.mjs
// Steps 3 to 6: join traced rows with settings-links.json, then class, override and sort every catalogue key.
import { find } from './manual.mjs';
import { classify } from './classes.mjs';
import { byName } from './link.mjs';

const pick = (rows, res) => rows.filter(r => r.name === res).sort((a, b) => a.screen - b.screen)[0];

export function build({ catalog, traces, matches, links, since, strs, pages, overrides, rowRes, internalUse }) {
  const byRes = new Map();
  for (const l of links) if (!byRes.has(l.name)) byRes.set(l.name, pick(links, l.name));
  const rowOf = res => byRes.get(res) ?? (strs.has(res) ? { title: strs.get(res), name: res, screens: [], route: null } : null);
  const names = byName(catalog.map(c => c.k).filter(k => !matches.has(k)), rowRes);
  const out = {}, unmapped = [];
  for (const { k, t } of catalog) {
    const o = overrides[k], m = matches.get(k), tr = traces.get(k);
    let res = o?.res ?? m?.row.res ?? names.get(k), via = o?.res ? 'override' : m ? 'source' : names.get(k) ? 'name' : null;
    let row = res && rowOf(res);
    const c = o?.cls ? { cls: o.cls, why: o.reason } : classify(k, t, row && { comp: m?.row.comp }) ?? internalUse(k, tr);
    if (c?.cls === 'internal') { row = null; via = null; }
    if (!c) { unmapped.push({ k, row, tr }); continue; }
    if (o?.cls) via = 'override';
    const e = { cls: c.cls, via: via ?? 'source', basis: (tr?.basis ?? []).slice(0, 6) };
    if (row) {
      const screens = row.screens ?? [];
      Object.assign(e, { title: row.title, res, route: row.route, path: [...screens, row.title] });
      e.since = since.settings[res] ?? since.routes[row.route] ?? null;
      const ref = find(pages, e.path);
      if (ref) e.manual = ref;
      if (m) e.basis = [...new Set([...e.basis, m.row.at])].slice(0, 7);
    }
    if (c.why) e.why = c.why;
    out[k] = e;
  }
  return { map: Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1))), unmapped };
}
