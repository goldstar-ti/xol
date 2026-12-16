import { checks, type Verdict } from '../../../lib/contrast';
import { css } from '../../../lib/colour';
import { useStore } from '../../../lib/store';

const WORDS: Record<Verdict, string> = { good: 'Good for all labels', fair: 'Fair, large labels only', poor: 'Poor, hard to read' };

export function Contrast() {
  const s = useStore(), list = s.doc ? checks(s.doc, s.themeId) : [];
  if (!list.length) return null;
  return <section className="xo-wiz-contrast" aria-label="Contrast">
    <h4>Contrast</h4>
    <ul>{list.map(c => <li key={c.id} className="xo-contrast-row" data-verdict={c.verdict}>
      <span className="xo-contrast-name">{c.name}</span>
      <i className="wb-swatch" style={{ background: css(c.face) }} role="img" aria-label={`${c.name} face`} />
      <i className="wb-swatch" style={{ background: css(c.letter) }} role="img" aria-label={`${c.name} letter`} />
      <span className="xo-contrast-ratio">{c.ratio.toFixed(1)} to 1</span>
      <span>{WORDS[c.verdict]}</span></li>)}</ul></section>;
}
