// One row of the All settings card: name (a link to its widget when one owns it), control, reset, favourite and help.
import type { Field as F } from '../lib/types';
import { Field, label } from './Field';
import { Secret } from './JsonTree';
import type { Entry } from './registry';
import { IconBtn } from './wb';

export type Setting = { k: string; t: string; g: string; p: string };
type Props = { r: Setting; f: F; value: any; owner?: Entry; fav: boolean; help: string; secret?: 'show' | 'hide'; onChange(v: any): void; onFav(): void; onOpen(e: Entry): void };

export function SettingRow({ r, f, value, owner, fav, help, secret, onChange, onFav, onOpen }: Props) {
  const name = label(r.k), set = value != null;
  return <div className={`wb-row${set ? ' wb-row-set' : ''}${f.t === 'text' || f.t === 'json' ? ' wb-row-wide' : ''}`} data-help={`setting:${r.k}`} data-tip={name} data-secret={secret ? '' : undefined}>
    <label>{owner
      ? <><button className="wb-name" data-tip={`Show the ${owner.title} widget`} onClick={() => onOpen(owner)}>{name}</button><span className="wb-wmark" aria-hidden="true" /></>
      : name}</label>
    <div>
      {secret ? (set ? <Secret name={name} value={value} can={secret === 'show'} /> : <span className="xo-tree-val">Not set</span>)
        : f.t === 'bool' ? <input type="checkbox" className="wb-toggle" aria-label={name} checked={!!value} onChange={e => onChange(e.target.checked)} />
        : <Field compact name={name} f={f} value={value} onChange={onChange} />}
      {set && !secret && <IconBtn bare icon="reset" label={`Clear ${name.toLowerCase()}`} onClick={() => onChange(null)} />}
    </div>
    <button className="wb-icon-bare" aria-pressed={fav} aria-label={`${fav ? 'Remove' : 'Add'} ${name.toLowerCase()} ${fav ? 'from' : 'to'} favourites`} data-tip={fav ? 'Remove from favourites' : 'Add to favourites'} onClick={onFav}>{fav ? '★' : '☆'}</button>
    {r.p ? <a className="wb-help" href={`${help}${r.p}/`} target="_blank" rel="noreferrer" aria-label={`Help for ${name}`}>?</a> : <span className="wb-help" />}
  </div>;
}
