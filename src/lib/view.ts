// file: src/lib/view.ts
// View state shared by cards that sit side by side on the one canvas.
import { create } from 'zustand';
import type { Range } from '../ui/SelectBar';

type View = {
  side: 'portrait' | 'landscape'; add: boolean; range: Range; group: string; find: string;
  set(p: Partial<Omit<View, 'set'>>): void;
};
export const useView = create<View>(set => ({ side: 'portrait', add: false, range: 'reading', group: 'Keys', find: '', set }));
