// file: scripts/helpmap/report.mjs
// Step 7: the coverage report, written as markdown.
import { execFileSync } from 'node:child_process';

const words = s => new Set(s.replace(/_(title|label)$/, '').split('_').filter(w => w.length > 1));
const near = (k, links) => {
  const kw = words(k);
  let best = null, top = 0.4;
  for (const l of links) {
    const lw = words(l.name), j = [...kw].filter(w => lw.has(w)).length / new Set([...kw, ...lw]).size;
    if (j > top) { top = j; best = l; }
  }
  return best ? `${best.name} ("${best.title}")` : 'none';
};

export function report({ catalog, map, unmapped, matches, links, src }) {
  const cls = c => Object.values(map).filter(e => e.cls === c).length;
  const yours = cls('yours'), cov = (100 * yours) / (yours + unmapped.length);
  const commit = execFileSync('git', ['-C', src, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  const group = Object.fromEntries(catalog.map(c => [c.k, c.g]));
  const L = [
    '# Help map report', '',
    `Coverage of yours to set: ${cov.toFixed(1)}% (${yours} mapped yours of ${yours + unmapped.length} yours plus unmapped).`, '',
    `Source: wmkeyboard checkout ${commit}. Catalogue: ${catalog.length} keys.`, '',
    '| Class | Keys |', '| --- | ---: |',
    `| yours | ${yours} |`, `| internal | ${cls('internal')} |`, `| credential | ${cls('credential')} |`, `| unmapped | ${unmapped.length} |`, '',
    `By route of tracing: ${['source', 'name', 'override'].map(v => `${v} ${Object.values(map).filter(e => e.via === v).length}`).join(', ')}.`, '',
    '## Unmapped keys', '',
    'Each key is listed with the reason it is open. None is guessed. Many are lists and tables that a dedicated editor changes, not a settings row.', '',
  ];
  for (const g of [...new Set(unmapped.map(u => group[u.k]))].sort()) {
    L.push(`### ${g}`, '');
    for (const u of unmapped.filter(x => group[x.k] === g)) L.push(`- \`${u.k}\`: ${u.tr ? 'no settings row reads it' : 'its constant is not in this checkout'}; nearest title ${near(u.k, links)}`);
    L.push('');
  }
  const weak = [...matches].filter(([k]) => map[k]?.via === 'source').sort((a, b) => a[1].s - b[1].s || (a[0] < b[0] ? -1 : 1)).slice(0, 20);
  L.push('## Twenty least certain traces', '', 'Lowest score first. The score adds setter, property and title-word evidence.', '');
  for (const [k, v] of weak) L.push(`- \`${k}\` to \`${v.row.res}\` (score ${v.s.toFixed(1)}, ${v.how}; ${v.row.at})`);
  return `${L.join('\n')}\n`;
}
