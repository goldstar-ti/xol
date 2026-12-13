// file: scripts/manual/shots.mjs
// Copies the screenshots the pages use and records their size from the WebP header.
import { readFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { writeIfChanged, stats } from './walk.mjs';

export function webpSize(b) {
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  throw new Error('not a WebP file');
}

export function copyShots({ site, out, refs, manifest }) {
  const byId = new Map(manifest.map(m => [m.id, m]));
  const shots = [], missing = [];
  let copied = 0, bytes = 0;
  for (const [id, page] of [...refs].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const m = byId.get(id);
    const src = m && { light: m.file, ...(m.dark && { dark: m.dark }) };
    const found = src ? Object.entries(src).filter(([, f]) => existsSync(join(site, f))) : [];
    if (!found.length) { missing.push(id); continue; }
    const files = {};
    let size;
    for (const [mode, f] of found) {
      const to = `${id}.${mode}.webp`, dest = join(out, 'shots', to);
      const buf = readFileSync(join(site, f));
      mkdirSync(dirname(dest), { recursive: true });
      if (!existsSync(dest) || Buffer.compare(readFileSync(dest), buf)) { copyFileSync(join(site, f), dest); stats.written++; }
      files[mode] = to;
      size ??= webpSize(buf);
      copied++;
      bytes += buf.length;
    }
    shots.push({ id, page, caption: m.caption, files, width: size[0], height: size[1] });
  }
  return { shots, missing, copied, bytes };
}

export const writeShotsJson = (file, shots, missing) => writeIfChanged(file, `${JSON.stringify({ shots, missing }, null, 2)}\n`);
