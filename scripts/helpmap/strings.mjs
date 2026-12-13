// file: scripts/helpmap/strings.mjs
// The app's own on-screen words: every <string name="..."> in the checkout's values/*.xml, used when settings-links.json has no row.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };

export function strings(root) {
  const dir = join(root, 'app/src/main/res/values');
  const out = new Map();
  for (const f of readdirSync(dir).filter(f => /^strings.*\.xml$/.test(f)).sort())
    for (const m of readFileSync(join(dir, f), 'utf8').matchAll(/<string\s+name="(\w+)"[^>]*>([\s\S]*?)<\/string>/g))
      out.set(m[1], m[2].replace(/<[^>]+>/g, '').replace(/&\w+;/g, e => ENT[e] ?? e).replace(/\\(['"@?])/g, '$1').replace(/\\n/g, ' ').trim());
  return out;
}
