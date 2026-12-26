// The live keyboard: you type on it as usual, and its Edit button turns it into the editor and back.
import { bridge } from './bridge';
import { Btn, Icon } from './bits';
import { useStore } from './core/store';
import type { Key } from './core/types';
import { fi } from './find';
import { nameOf } from './hold';
import { Pic } from './settings';
import { show, toast, ui, useUi } from './state';

let caps = false;
/** One press while Edit is off. It types, and changes nothing about the keyboard. */
export function type(k: Key) {
  bridge.buzz(); const t = ui().typed, a = k.action.type, put = (x: string) => { ui().set({ typed: (t + x).slice(-400) }); caps = false; };
  if (a === 'text') put(caps ? (k.output ?? k.label ?? '').toUpperCase() : k.output ?? k.label ?? '');
  else if (a === 'space') put(' '); else if (a === 'enter' || a === 'newline') put('\n'); else if (a === 'delete') ui().set({ typed: [...t].slice(0, -1).join('') }); else if (a === 'shift') caps = !caps;
  else toast(`On the phone this is ${nameOf(k)}.`);
}
export const startEditing = () => { bridge.buzz(); show('settings'); ui().set({ editing: true, folded: false, fitting: false }); useStore.getState().set({ sel: [] }); fi().set({ scene: 'keys', view: 'main', part: 'size', spot: {}, q: null, chg: false, focus: '', open: '', mo: '', jump: fi().jump + 1 }); };
export const doneEditing = () => { bridge.buzz(); show('live'); };
/** Shown across the top of the keyboard for as long as Edit is on. */
export const EditOn = () => <div className="edit-on"><Pic id="_draw" s={19} /><span><b>Edit is on</b> Tap for options, hold to move</span><Btn small main icon="check" onClick={doneEditing}>Done</Btn></div>;
export function TypePanel() {
  const typed = useUi(u => u.typed);
  return <div className="panel typing"><div className="msg them">Are we still on for dinner?</div>
    <div className="msg box">{typed}<i />{!typed && <span>Type below</span>}</div>
    <div className="row"><Btn small icon="trash" disabled={!typed} onClick={() => ui().set({ typed: '' })}>Clear</Btn></div>
    <p className="hint"><Icon id="keys" s={18} /> The keys type as usual. Tap <b>Edit</b> on the toolbar and the same keyboard becomes the editor.</p></div>;
}
