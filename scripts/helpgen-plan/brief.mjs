// Writes a plan file as JSON plus a readable .md brief beside it, because agents read these with a paged file reader.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const outPath = file => file.replace(/\.json$/, '.out.json');

export function writePlan(file, plan) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(plan)}\n`);
  const items = plan.kind === 'survey' ? [plan] : plan.items, first = items[0];
  const shape = plan.kind === 'survey' ? 'one JSON object matching the ANSWER SCHEMA.' : 'one JSON object keyed by item id; each value matches the ANSWER SCHEMA.';
  const parts = [`OUTPUT FILE: ${outPath(file)}`, `OUTPUT SHAPE: ${shape}`, '===== SYSTEM (your rules) =====', first.system, '===== ANSWER SCHEMA =====', JSON.stringify(first.schema, null, 2)];
  for (const it of items) parts.push(`===== ITEM ${it.id} =====`, it.user);
  parts.push('===== END =====');
  writeFileSync(file.replace(/\.json$/, '.md'), `${parts.join('\n')}\n`);
}
