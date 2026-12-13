// `apply <notes.json>`: writes the edits and approvals from the Help review card into src/schema/help/<area>.json and keeps the notes for the next rewrite.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { applyEdit } from '../../src/lib/helpreview.ts';
import { CliError } from './cli.mjs';
import { loadEntries, saveEntries } from './runs.mjs';

const AREA = /^[a-z]+$/;

export function apply(ctx, o) {
  if (!o.file) throw new CliError('apply needs a notes file: npm run helpgen -- apply <notes.json>. Export one from the Help review card.');
  let notes;
  try { notes = JSON.parse(readFileSync(resolve(o.file), 'utf8')); } catch (e) { throw new CliError(`Could not read ${o.file}: ${e.message}`); }
  if (notes?.format !== 'xol-help-notes' || !Array.isArray(notes.entries)) throw new CliError(`${o.file} is not a help notes file. Export one from the Help review card.`);
  const files = new Map(), report = [];
  let applied = 0;
  for (const n of notes.entries) {
    if (!AREA.test(n.area ?? '') || !existsSync(join(ctx.work, 'src', 'schema', 'help', `${n.area}.json`))) { report.push(`${n.id}: no help file for area ${n.area}, skipped.`); continue; }
    if (!files.has(n.area)) files.set(n.area, loadEntries(ctx.work, n.area));
    const e = files.get(n.area)[n.id];
    if (!e) { report.push(`${n.id}: not found in ${n.area}, skipped.`); continue; }
    if (e.sourceHash !== n.sourceHash) { report.push(`${n.id}: the source changed since the notes were made (${n.sourceHash} then, ${e.sourceHash} now), so nothing was applied. Review it again.`); continue; }
    let next = e;
    if (n.edit) next = { ...applyEdit(e, n.edit), generated: e.generated ?? { summary: e.summary, tryIt: e.tryIt, ...(e.values && { values: e.values }), ...(e.options && { options: e.options }), ...(e.onOff && { onOff: e.onOff }) }, status: 'edited' };
    if (n.approve) next = { ...next, status: 'approved' };
    if (next !== e) { files.get(n.area)[n.id] = next; applied++; }
  }
  for (const [area, entries] of files) saveEntries(ctx.work, area, entries);
  const dir = join(ctx.work, '.helpgen', 'notes');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, basename(o.file)), `${JSON.stringify(notes, null, 1)}\n`);
  ctx.log(`Applied ${applied} of ${notes.entries.length} entries. Notes kept in .helpgen/notes/${basename(o.file)}.`);
  for (const r of report) ctx.log(r);
  return 0;
}
