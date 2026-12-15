// The reading bar's controls as data: what each is called, how it draws, and how its value reads in the quick label.
import { FONTS, FONT_IDS, type Axis, type NumKey, type Reading } from '../../lib/reading';

export type Kind = 'num' | 'bool' | 'choice' | 'font' | 'colour';
export type Ctl = { key: keyof Reading; icon: string; name: string; kind: Kind; unit?: string; axis?: Axis };

export const CTLS: Ctl[] = [
  { key: 'theme', icon: 'reading-theme', name: 'reading theme', kind: 'choice' },
  { key: 'font', icon: 'font', name: 'font', kind: 'font' },
  { key: 'size', icon: 'text-larger', name: 'size', kind: 'num', unit: ' px' },
  { key: 'lineHeight', icon: 'line-height', name: 'line height', kind: 'num' },
  { key: 'measure', icon: 'line-length', name: 'line length', kind: 'num', unit: ' characters' },
  { key: 'weight', icon: 'weight', name: 'weight', kind: 'num' },
  { key: 'width', icon: 'letter-width', name: 'letter width', kind: 'num', unit: '%', axis: 'width' },
  { key: 'tracking', icon: 'letter-spacing', name: 'letter spacing', kind: 'num', unit: ' em' },
  { key: 'wordSpacing', icon: 'word-spacing', name: 'word spacing', kind: 'num', unit: ' em' },
  { key: 'paraSpacing', icon: 'para-spacing', name: 'paragraph spacing', kind: 'num', unit: ' em' },
  { key: 'align', icon: 'align', name: 'alignment', kind: 'choice' },
  { key: 'hyphens', icon: 'hyphens', name: 'hyphenation', kind: 'bool' },
  { key: 'columns', icon: 'columns', name: 'columns', kind: 'num' },
  { key: 'opsz', icon: 'opsz', name: 'optical sizing', kind: 'bool', axis: 'opsz' },
  { key: 'grade', icon: 'grade', name: 'grade', kind: 'num', axis: 'grade' },
  { key: 'text', icon: 'text-colour', name: 'text colour', kind: 'colour' },
  { key: 'background', icon: 'background-colour', name: 'background colour', kind: 'colour' },
  { key: 'link', icon: 'link-colour', name: 'link colour', kind: 'colour' },
  { key: 'tableSize', icon: 'table', name: 'table size', kind: 'num', unit: ' px' },
  { key: 'tableFont', icon: 'table-font', name: 'table font', kind: 'choice' },
  { key: 'codeSize', icon: 'code', name: 'code size', kind: 'num', unit: ' px' },
  { key: 'codeFont', icon: 'code-font', name: 'code font', kind: 'choice' },
];
export const SIX = ['font', 'size', 'lineHeight', 'measure', 'weight', 'theme'];
export const label = (c: Ctl) => `${c.name[0].toUpperCase()}${c.name.slice(1)}`;

export const NAMES: Record<string, string> = { app: 'Match the app', paper: 'Paper', sepia: 'Sepia', night: 'Night', start: 'Left aligned', justify: 'Justified', mono: 'Monospace', ...Object.fromEntries(FONT_IDS.map(f => [f, FONTS[f].label])) };
const NULLS: Partial<Record<keyof Reading, string>> = { measure: 'Window width', tableSize: 'Same as text', codeSize: 'Same as text', tableFont: 'Same as text', codeFont: 'Same as text', text: "Theme's colour", background: "Theme's colour", link: "Theme's colour" };

export function valueText(r: Reading, c: Ctl): string {
  const v = r[c.key];
  if (v === null) return NULLS[c.key] ?? '';
  if (typeof v === 'boolean') return v ? 'On' : 'Off';
  if (typeof v === 'number') return `${v}${c.unit ?? ''}`;
  return NAMES[v] ?? v;
}
export const numKey = (c: Ctl) => c.key as NumKey;
