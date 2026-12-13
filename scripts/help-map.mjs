// file: scripts/help-map.mjs
// Builds src/schema/help.map.json and docs/help-map-report.md: every stored key in the app's own words.
// Usage: node scripts/help-map.mjs [path to a wmkeyboard checkout, default /home/pj/projects/wmkeyboard]
import { readFileSync, writeFileSync } from 'node:fs';
import { load, constants } from './helpmap/source.mjs';
import { trace } from './helpmap/properties.mjs';
import { rows } from './helpmap/screens.mjs';
import { link, shares } from './helpmap/link.mjs';
import { usage } from './helpmap/classes.mjs';
import { strings } from './helpmap/strings.mjs';
import { paths } from './helpmap/manual.mjs';
import { build } from './helpmap/build.mjs';
import { report } from './helpmap/report.mjs';

const src = process.argv[2] ?? '/home/pj/projects/wmkeyboard';
const here = p => new URL(`../${p}`, import.meta.url);
const json = p => JSON.parse(readFileSync(here(p), 'utf8'));
const catalog = json('src/schema/settings.catalog.json'), links = json('manual/settings-links.json');
const settings = load(src, 'core/settings/src/main');
const traces = trace(settings, constants(settings));
const strs = strings(src);
const linkMap = new Map(links.map(l => [l.name, l]));
for (const [res, title] of strs) if (!linkMap.has(res)) linkMap.set(res, { title });
const app = load(src, 'app/src/main');
const screens = rows(app);
const matches = link(traces, screens, linkMap);
const { map, unmapped } = build({
  catalog, traces, matches, links, since: json('manual/settings-since.json'), strs,
  pages: paths(new URL('../public/manual/pages', import.meta.url).pathname), overrides: json('scripts/help-map.overrides.json'), rowRes: new Set(screens.map(r => r.res)), internalUse: usage(app, shares(traces)),
});
writeFileSync(here('src/schema/help.map.json'), `${JSON.stringify(map, null, 1)}\n`);
writeFileSync(here('docs/help-map-report.md'), report({ catalog, map, unmapped, matches, links, src }));
const n = c => Object.values(map).filter(e => e.cls === c).length;
console.log(`yours ${n('yours')}, internal ${n('internal')}, credential ${n('credential')}, unmapped ${unmapped.length}`);
