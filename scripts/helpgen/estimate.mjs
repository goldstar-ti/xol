// Counts tokens through the client and prices writer plus checker. Spends nothing.
// `total` is the expected figure with cache hits; `worst` is what the gate checks: no cache hits, and output at the assumed length plus 50%.
import { prices, cost } from './prices.mjs';

const count = (client, p) => client.messages.countTokens({ model: p.model, system: p.system, messages: p.messages, output_config: p.output_config }).then(r => r.input_tokens);

const WORST = 1.5;

export async function estimate(ctx, reqs, { batch = true, cached = true, outTokens = prices.assume.writerOutput } = {}) {
  if (!reqs.length) return { entries: 0, input: 0, output: 0, writer: 0, checker: 0, total: 0, worstWriter: 0, worstChecker: 0, worst: 0 };
  const model = reqs[0].params.model;
  const prefix = cached ? await count(ctx.client, { ...reqs[0].params, messages: [{ role: 'user', content: '.' }] }) : 0;
  const wOut = outTokens * WORST, cOut = prices.assume.checkerOutput * WORST;
  let input = 0, writer = cost(model, { cache_creation_input_tokens: prefix }, batch), checker = 0, worstWriter = 0, worstChecker = 0;
  for (const r of reqs) {
    const n = await count(ctx.client, r.params), rest = Math.max(0, n - prefix);
    input += n;
    writer += cost(model, { input_tokens: rest, cache_read_input_tokens: prefix, output_tokens: outTokens }, batch);
    worstWriter += cost(model, { input_tokens: n, output_tokens: wOut }, batch);
    if (cached) worstChecker += cost(model, { input_tokens: n + wOut, output_tokens: cOut }, batch);
    if (cached) checker += cost(model, { input_tokens: rest + outTokens, cache_read_input_tokens: prefix, output_tokens: prices.assume.checkerOutput }, batch);
  }
  const output = reqs.length * outTokens;
  return { entries: reqs.length, input, output, writer, checker, total: writer + checker, worstWriter, worstChecker, worst: worstWriter + worstChecker };
}

export const usd = n => `$${n.toFixed(2)}`;
export const summary = (area, e) => `${area}: ${e.entries} entries, ${e.input} input tokens, ${e.output} output tokens assumed. Writer ${usd(e.writer)}, checker ${usd(e.checker)}, total ${usd(e.total)} (batch prices, one-hour cache). Worst case ${usd(e.worst)}: no cache hits, output 50% longer. The budget is checked against the worst case.`;
