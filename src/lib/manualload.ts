// Fetches the manual's contents list and its search index, each once and only when asked for. A failed fetch is tried again next time.
import type { Entry } from './manualnav';
import { index, type Chunk, type Ix } from './search';

const get = async <T,>(f: string): Promise<T | undefined> => { try { const r = await fetch(`${import.meta.env.BASE_URL}manual/${f}`); return r.ok ? await r.json() : undefined; } catch { return undefined; } };
const once = <T,>(f: () => Promise<T | undefined>) => { let p: Promise<T | undefined> | undefined; return () => p ??= f().then(v => { if (v === undefined) p = undefined; return v; }); };

export const loadIndex = once(() => get<Entry[]>('index.json'));
export const loadSearch = once<Ix>(async () => { const s = await get<{ version: number; chunks: Chunk[] }>('search.json'); return s?.version === 1 ? index(s.chunks) : undefined; });
