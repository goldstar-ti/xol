// Prices and the one cost formula, shared by estimate (assumed usage) and the ledger (returned usage).
import { readFileSync } from 'node:fs';

export const prices = JSON.parse(readFileSync(new URL('./prices.json', import.meta.url), 'utf8'));

export function cost(model, u, batch = true) {
  const m = prices.models[model];
  if (!m) throw new Error(`No price for ${model} in scripts/helpgen/prices.json.`);
  const n = k => u[k] ?? 0;
  const usd = (n('input_tokens') * m.input + n('cache_read_input_tokens') * m.cacheRead
    + n('cache_creation_input_tokens') * m.cacheWrite1h + n('output_tokens') * m.output) / 1e6;
  return batch ? usd * prices.batchDiscount : usd;
}
