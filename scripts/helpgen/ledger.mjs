// Actual spend from returned usage, one JSON line each, in .helpgen/ledger.jsonl.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { cost } from './prices.mjs';

const file = work => join(work, '.helpgen', 'ledger.jsonl');

// One row per batch id and custom id: a result collected twice is not charged twice.
export function record(work, { area, id, model, kind, usage, batch = true, batchId, custom }) {
  if (batchId && rows(work).some(r => r.batchId === batchId && r.custom === custom)) return 0;
  mkdirSync(dirname(file(work)), { recursive: true });
  const usd = cost(model, usage, batch);
  appendFileSync(file(work), `${JSON.stringify({ t: new Date().toISOString(), area, id, batchId, custom, model, kind, usage, usd })}\n`);
  return usd;
}

export const rows = work => existsSync(file(work)) ? readFileSync(file(work), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
export const total = (work, area) => rows(work).filter(r => !area || r.area === area).reduce((s, r) => s + r.usd, 0);
