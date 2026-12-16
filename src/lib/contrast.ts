// WCAG 2 contrast for theme colours, which are unsigned ARGB numbers (see colour.ts).
import { STATES } from '../ui/widgets/KeyStates';
import type { Doc } from './types';

export type Verdict = 'good' | 'fair' | 'poor';
export type Check = { id: string; name: string; face: number; letter: number; ratio: number; verdict: Verdict };

const channels = (c: number) => [(c >>> 16) & 255, (c >>> 8) & 255, c & 255];
const over = (top: number, under: number[]) => { const a = (top >>> 24) / 255; return channels(top).map((v, i) => v * a + under[i] * (1 - a)); };
const light = (rgb: number[]) => rgb.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);

// The ratio of a label colour on a face colour. The face is composited over the board first, then the label over the face.
export function ratio(label: number, face: number, board = 0xff000000) {
  const under = over(face, channels(board)), [hi, lo] = [light(over(label, under)), light(under)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}
export const verdict = (r: number): Verdict => r >= 4.5 ? 'good' : r >= 3 ? 'fair' : 'poor';

// Each key state's label against its face, with the key's own colours standing in for an unset one (as the key states card draws them).
export function checks(doc: Doc, themeId: string): Check[] {
  const t = doc.themes.find(x => x.id === themeId) ?? doc.themes[0];
  if (!t) return [];
  const board = (t.boardBackground as number | null | undefined) ?? (t.dark ? 0xff000000 : 0xffffffff), num = (v: unknown, d: number) => typeof v === 'number' ? v : d;
  return STATES.map(s => {
    const face = num(t[s.face] ?? t.keyBackground, 0xff303338), letter = num(t[s.letter] ?? t.keyText, 0xffe9e9ee), r = ratio(letter, face, board);
    return { id: s.id, name: s.name, face, letter, ratio: r, verdict: verdict(r) };
  });
}
