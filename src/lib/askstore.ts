// The Ask box's own browser storage: the key (wmks.askkey), the model, cap and weekly spend (wmks.ask) and the conversations (wmks.askthreads).
// Nothing here is read by a session, an export or the help settings (wmks.help).
import type { Msg } from './asktypes';
import { create } from 'zustand';
import { MODELS, weekStart, weekly } from './askcost';

export type Turn = { q: string; a: string; cost: number; model: string; sent: unknown[]; note?: string };
export type Thread = { id: string; at: number; title: string; turns: Turn[]; messages: Msg[] };
type Spent = { week: string; usd: number };
type State = {
  key: string; model: string; cap: number; spent: Spent; threads: Thread[]; current: string | null;
  setKey(k: string): void; forget(): void; setModel(m: string): void; setCap(n: number): void;
  select(id: string | null): void; remove(id: string): void; save(id: string | null, turn: Turn, messages: Msg[], now?: Date): string;
};

let n = 0;
export const KEY = 'wmks.askkey', SETTINGS = 'wmks.ask', THREADS = 'wmks.askthreads', MAX_THREADS = 40;
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const json = (k: string): any => { try { return JSON.parse(read(k) ?? 'null'); } catch { return null; } };

export function loadSettings(now = new Date()) {
  const v = json(SETTINGS), s = v?.spent;
  return {
    model: MODELS.includes(v?.model) ? v.model as string : MODELS[0],
    cap: typeof v?.cap === 'number' && Number.isFinite(v.cap) && v.cap >= 0 ? v.cap as number : 5,
    spent: { week: weekStart(now), usd: s && typeof s.week === 'string' && typeof s.usd === 'number' ? weekly(s, now) : 0 },
  };
}
const loadThreads = (): Thread[] => { const v = json(THREADS); return Array.isArray(v) ? v.filter(t => typeof t?.id === 'string' && Array.isArray(t.turns) && Array.isArray(t.messages)) : []; };

export const useAsk = create<State>((set, get) => ({
  key: read(KEY) ?? '', ...loadSettings(), threads: loadThreads(), current: null,
  setKey: key => set({ key: key.trim() }),
  forget: () => set({ key: '' }),
  setModel: model => set({ model }),
  setCap: cap => set({ cap: Math.max(0, cap) }),
  select: current => set({ current }),
  remove: id => set(s => ({ threads: s.threads.filter(t => t.id !== id), current: s.current === id ? null : s.current })),
  save: (id, turn, messages, now = new Date()) => {
    const s = get(), old = s.threads.find(t => t.id === id), at = now.getTime();
    const t: Thread = old ? { ...old, at, turns: [...old.turns, turn], messages } : { id: `t${at.toString(36)}${n++}`, at, title: turn.q.slice(0, 60), turns: [turn], messages };
    set({ threads: [t, ...s.threads.filter(x => x.id !== t.id)].slice(0, MAX_THREADS), current: t.id, spent: { week: weekStart(now), usd: weekly(s.spent, now) + turn.cost } });
    return t.id;
  },
}));

// Threads are the only large value; when the browser refuses them, the oldest go first.
function put(k: string, v: string) { try { localStorage.setItem(k, v); return true; } catch { return false; } }
useAsk.subscribe(({ key, model, cap, spent, threads }) => {
  if (key) put(KEY, key); else try { localStorage.removeItem(KEY); } catch { /* storage is optional */ }
  put(SETTINGS, JSON.stringify({ model, cap, spent }));
  for (let n = threads.length; n >= 0 && !put(THREADS, JSON.stringify(threads.slice(0, n))); n--);
});
