// Three small keyboards. Click the dashed strip on one to cycle that layer's setting through default, on and off; two chips do the same for hints and shift symbols.
import { usePreview } from '../../lib/preview';
import { look, STATES } from './KeyStates';

const BOARDS = [['number_row', 'Letters', 'Number row', 8], ['number_row_in_symbols', 'Symbols', 'Number row in symbols', 8], ['number_row_on_keypad', 'Keypad', 'Number row on keypad', 3]] as const;
const CHIPS = [['number_row_hints', 'Hints'], ['number_row_shift_symbols', 'Shift symbols']] as const;
export const FIELDS = [...BOARDS.map(b => b[0]), ...CHIPS.map(c => c[0])];
const word = (v: unknown) => v == null ? 'default' : v ? 'on' : 'off';

export function NumberRow() {
  const p = usePreview(), flag = (f: string) => p.get(f).value as boolean | undefined;
  const cycle = (f: string) => p.put(f, flag(f) == null ? true : flag(f) ? false : null);
  const hints = flag('number_row_hints') !== false;
  return <div className="xo-nr" style={look(p.theme, STATES[0])}>
    {BOARDS.map(([f, name, aria, cols]) => <div key={f} className="xo-nr-board">
      <div className="xo-nr-keys">
        <button className="xo-nr-strip" data-state={word(flag(f))} aria-label={`${aria}: ${word(flag(f))}`} title={`${aria}: ${word(flag(f))}`} onClick={() => cycle(f)}>123456</button>
        {[0, 1, 2].map(r => <div key={r} className="xo-minirow-s">{Array.from({ length: cols }, (_, i) => <span key={i} className="xo-mini" />)}</div>)}
      </div>
      <b>{name}</b></div>)}
    <div className="xo-nr-side">
      <span className="wb-key xo-nr-sample" style={look(p.theme, STATES[0])}>1{hints && <small>!</small>}</span>
      <div className="xo-nr-chips">
        {CHIPS.map(([f, name]) => <button key={f} className="xo-chip" data-state={word(flag(f))} aria-label={`${name}: ${word(flag(f))}`} onClick={() => cycle(f)}>{name}</button>)}
      </div>
    </div>
  </div>;
}
