// What an Ask answer cost, from the usage the API returns and the dated price table, and the weekly total against PJ's cap.
import prices from './askprices.json';

export type Usage = { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };
type Price = { input: number; output: number; cacheRead: number; cacheWrite: number };

export const MODELS = Object.keys(prices.models);
export const PRICE_DATE = prices.date;

export function cost(model: string, u: Usage): number {
  const p = (prices.models as Record<string, Price>)[model];
  if (!p) return 0;
  return ((u.input_tokens ?? 0) * p.input + (u.output_tokens ?? 0) * p.output + (u.cache_read_input_tokens ?? 0) * p.cacheRead + (u.cache_creation_input_tokens ?? 0) * p.cacheWrite) / 1e6;
}
export const sum = (model: string, us: Usage[]) => us.reduce((a, u) => a + cost(model, u), 0);

export const dollars = (n: number) => `$${n.toFixed(n > 0 && n < 0.01 ? 4 : 2)}`;

// The Monday of the local week containing `d`, as YYYY-MM-DD.
export function weekStart(d: Date): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
}

// This week's spend, which starts again from nothing on a new Monday.
export const weekly = (s: { week: string; usd: number }, now: Date) => s.week === weekStart(now) ? s.usd : 0;

// The question Send asks first, or null while this week's spend is under the cap.
export const capPrompt = (spent: number, cap: number) =>
  spent >= cap ? `This week's Ask spend is ${dollars(spent)} of your ${dollars(cap)} cap. Send anyway?` : null;
