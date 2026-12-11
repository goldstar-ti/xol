// file: scripts/extract.mjs
// Turns docs/PLAN.md into files, so no agent retypes code or reads the whole plan.
//   1. Every fenced block whose first line is a "file: <path>" comment is written to <path>.
//   2. Every "### P<n>.<n>" section is written to docs/plan/<ID>.md with those blocks replaced by a pointer.
// Usage: node scripts/extract.mjs [--force]   (without --force, existing files are left alone)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const plan = readFileSync('docs/PLAN.md', 'utf8').replace(/\r\n/g, '\n'), force = process.argv.includes('--force');
const put = (p, text, always) => { if (!always && !force && existsSync(p)) return console.log('kept   ', p); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); console.log('wrote  ', p); };
const F = '`'.repeat(3);                                    // a code fence, spelt so this file can sit inside one
const BLOCK = new RegExp(`${F}[\\w-]*\\n((?:\\/\\/|#|\\/\\*) file: (\\S+)[^\\n]*\\n[\\s\\S]*?)${F}\\n`, 'g');
for (const [, body, path] of plan.matchAll(BLOCK)) put(path, body);
for (const part of plan.split(/^(?=### P\d+\.\d+ )/m).slice(1)) {
  const id = part.match(/^### (P\d+\.\d+)/)[1], end = part.search(/^##? /m);
  put(`docs/plan/${id}.md`, (end < 0 ? part : part.slice(0, end)).replace(BLOCK, (_, __, path) => `(code: ${path})\n`), true);
}
