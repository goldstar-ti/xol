// Run state per area in .helpgen/runs/<area>.json: batches in flight, refusals, errors, and whether the budget stopped it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const file = (work, area) => join(work, '.helpgen', 'runs', `${area}.json`);

export function loadRun(work, area) {
  const f = file(work, area);
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { area, budget: 0, batches: [], refused: {}, errors: {}, stopped: false };
}

export function saveRun(work, run) {
  mkdirSync(join(work, '.helpgen', 'runs'), { recursive: true });
  writeFileSync(file(work, run.area), `${JSON.stringify(run, null, 1)}\n`);
}

export const inflight = (run, kind) => new Set(run.batches.filter(b => !b.collected && (!kind || b.kind === kind)).flatMap(b => b.ids));

// Estimated dollars of batches not yet collected, counted as spent until they are.
export const pending = run => run.batches.filter(b => !b.collected).reduce((s, b) => s + (b.estimate ?? 0), 0);

const helpFile = (work, area) => join(work, 'src', 'schema', 'help', `${area}.json`);
export const loadEntries = (work, area) => existsSync(helpFile(work, area)) ? JSON.parse(readFileSync(helpFile(work, area), 'utf8')) : {};
export function saveEntries(work, area, entries) {
  mkdirSync(join(work, 'src', 'schema', 'help'), { recursive: true });
  writeFileSync(helpFile(work, area), `${JSON.stringify(entries, null, 1)}\n`);
}
