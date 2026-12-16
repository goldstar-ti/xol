// BM25 search over the manual's section chunks. A port of search, tokenize, stem, queryTerms, STOP and ALIASES from
// docs/functions/_docs.ts in wasi-master/wmkeyboard, MIT licence, © 2026 Wasi Master. Pure: chunks in, ranked hits out.
export type Chunk = { path: string; anchor: string; title: string; heading: string; text: string };
export type Hit = Chunk & { score: number };
export type Ix = { chunks: Chunk[]; terms: Map<string, number>[]; lengths: number[]; avg: number; df: Map<string, number> };

const STOP = new Set('a an and are as at be by can do does for from how i in is it its me my of on or so that the this to was what when where which who why will with you your'.split(' '));

const ALIASES: Record<string, string[]> = {
  sougou: ['sogou'], 搜狗: ['sogou'], fcitx5: ['fcitx'], chinese: ['pinyin', 'cjk'], 中文: ['chinese', 'pinyin'], 拼音: ['pinyin'], 词库: ['dictionary', 'word', 'list'],
  japanese: ['kana', 'cjk'], cantonese: ['jyutping'], swipe: ['glide', 'gesture'], glide: ['swipe'], dict: ['dictionary'], wordlist: ['word', 'list'],
  autocorrect: ['correction'], ai: ['llm'], llm: ['ai'], skin: ['theme'], backup: ['restore'],
};

const KANA = '぀-ヿ㐀-䶿一-鿿豈-﫿';
export const HAN = new RegExp(`[${KANA}]`);
const PARTS = new RegExp(`[${KANA}]+|[^${KANA}]+`, 'g');

export function stem(word: string): string {
  if (word.length <= 4) return word;
  if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.endsWith('ing') && word.length > 6) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 5) return word.slice(0, -2);
  if (word.endsWith('es') && /(?:ss|x|ch|sh)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

// Stemmed words, with Han and kana as single characters and pairs.
export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const run of text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) {
    if (!HAN.test(run)) { if (!STOP.has(run)) out.push(stem(run)); continue; }
    for (const part of run.match(PARTS) ?? []) {
      if (!HAN.test(part)) { if (!STOP.has(part)) out.push(stem(part)); continue; }
      const chars = [...part];
      chars.forEach((c, i) => { out.push(c); if (i + 1 < chars.length) out.push(c + chars[i + 1]); });
    }
  }
  return out;
}

// The terms a query searches for, aliases included, each once.
export function queryTerms(query: string): string[] {
  const raw = query.normalize('NFKC').toLowerCase(), words = tokenize(raw), terms = new Set(words);
  for (const [word, also] of Object.entries(ALIASES)) {
    if (HAN.test(word) ? raw.includes(word) : words.includes(stem(word))) for (const t of also.flatMap(a => tokenize(a))) terms.add(t);
  }
  return [...terms];
}

export function index(chunks: Chunk[]): Ix {
  const terms: Map<string, number>[] = [], lengths: number[] = [], df = new Map<string, number>();
  for (const c of chunks) {
    const counts = new Map<string, number>();
    for (const [text, w] of [[`${c.title} ${c.heading}`, 3], [c.text, 1]] as const) for (const t of tokenize(text)) counts.set(t, (counts.get(t) ?? 0) + w);
    let n = 0;
    for (const [t, k] of counts) { n += k; df.set(t, (df.get(t) ?? 0) + 1); }
    terms.push(counts); lengths.push(n);
  }
  return { chunks, terms, lengths, avg: lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.length), df };
}

const K1 = 1.2, B = 0.75;

// The best sections for a query, at most one per anchor and two per page.
export function search(ix: Ix, query: string, limit: number): Hit[] {
  const terms = queryTerms(query), total = ix.chunks.length;
  if (!terms.length) return [];
  const scored: { at: number; score: number }[] = [];
  for (let at = 0; at < total; at++) {
    let score = 0, matched = 0;
    for (const t of terms) {
      const tf = ix.terms[at].get(t);
      if (!tf) continue;
      matched++;
      const df = ix.df.get(t) ?? 0, idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
      score += idf * tf * (K1 + 1) / (tf + K1 * (1 - B + B * ix.lengths[at] / ix.avg));
    }
    if (score > 0) scored.push({ at, score: score * (0.5 + matched / terms.length) });
  }
  scored.sort((a, b) => b.score - a.score || a.at - b.at);
  const perPage = new Map<string, number>(), hits: Hit[] = [];
  for (const { at, score } of scored) {
    const c = ix.chunks[at], seen = perPage.get(c.path) ?? 0;
    if (seen >= 2) continue;
    perPage.set(c.path, seen + 1);
    hits.push({ ...c, score: Math.round(score * 100) / 100 });
    if (hits.length >= limit) break;
  }
  return hits;
}
