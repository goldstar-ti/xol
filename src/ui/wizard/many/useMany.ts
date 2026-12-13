// What the several-keys wizard remembers beyond the document: the pattern chosen, the fields added to Shared, and the key open large.
import { create } from 'zustand';

type M = { pattern: string | null; chosen: string[]; open: string | null; saved: string[] };
const fresh: M = { pattern: null, chosen: [], open: null, saved: [] };
export const useMany = create<M>(() => fresh);
export const resetMany = () => useMany.setState(fresh);
