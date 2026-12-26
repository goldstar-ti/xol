// The ask: your question, the answer, and two buttons on every answer. Do it for me makes the change as one step you can undo. Show me how walks you through the real buttons.
import { useEffect, useRef, useState } from 'react';
import { bridge } from './bridge';
import { askClaude, builtIn, claude, EXAMPLES, matching, prompt, read } from './answers';
import { Btn, Icon } from './bits';
import { ROW, type Row } from './core/doc';
import { start } from './guide';
import { toPart } from './home';
import { already, run, tell, type Answer, type Option } from './plan';
import { Item, Pic } from './settings';
import { Sheet } from './sheets';
import { show, toast, ui, useUi } from './state';

type Said = { q: string; a?: Answer; rows?: Row[]; why?: string };
let kept: Said[] = [];   // stays while the app is open, so you can go and look, then come back
/** Shows what changed: the setting in its place, or the screen the change was made on. */
const where = (o: Option) => { const m = o.moves[0]; if (m.do === 'set' || m.do === 'open') { const r = ROW.get(m.key)!; return toPart(r.h, r.c === 'k' ? 'look' : 'main', r.k); } show(m.do === 'theme' || m.do === 'colour' || m.do === 'shape' ? 'theme' : 'keys'); };
function Plan({ o }: { o: Option }) {
  const opens = o.moves.every(m => m.do === 'open');
  const go = () => { bridge.buzz(); if (o.moves.every(already)) return toast('It’s already like that.'); const why = run(o.moves); if (why) return toast(why); ui().set({ sheet: '' }); where(o); toast(`Done: ${o.name}. Undo takes it back, and Send puts it on your keyboard.`); };
  return <div className="plan"><h3>{o.name}</h3><ul>{o.moves.map((m, i) => <li key={i}>{tell(m)}</li>)}</ul><div className="row">{!opens && <Btn main icon="check" onClick={go}>Do it for me</Btn>}<Btn icon="play" onClick={() => start(o.moves)}>Show me how</Btn></div></div>;
}
export function AskSheet() {
  const app = useUi(u => u.info.app), [list, setList] = useState<Said[]>(kept), [q, setQ] = useState(''), [busy, setBusy] = useState(false), [direct, setDirect] = useState(!!window.claude), [away, setAway] = useState(''), [paste, setPaste] = useState(''), stop = useRef<AbortController | null>(null), end = useRef<HTMLDivElement>(null), now = list[list.length - 1];
  useEffect(() => { let on = true; void claude().then(c => { if (on) setDirect(!!c); }); return () => { on = false; stop.current?.abort(); }; }, []);
  useEffect(() => { kept = list; end.current?.scrollIntoView({ block: 'nearest' }); }, [list, busy]);
  const past = () => list.filter(s => s.a?.from === 'claude').map(s => ({ q: s.q, a: `${s.a!.say} ${s.a!.options.map(o => o.name).join('; ')}` }));
  const put = (s: Said) => setList(l => [...l.filter(x => x.q !== s.q), s].slice(-6));
  // Built-in answers come first, at once and offline. A follow-up to Claude goes to Claude.
  const ask = (text: string) => { const t = text.trim(); if (!t) return; (document.activeElement as HTMLElement | null)?.blur?.(); setQ(''); setAway(''); const a = direct && now?.a?.from === 'claude' ? null : builtIn(t); if (a) return put({ q: t, a }); if (direct) return void far(t); put({ q: t, rows: matching(t, 5) }); };
  const far = async (t: string) => { setBusy(true); put({ q: t }); stop.current = new AbortController(); try { put({ q: t, a: await askClaude(t, past(), stop.current.signal) }); } catch (e) { put((e as { code?: string }).code === 'cancelled' ? { q: t, rows: matching(t, 5) } : { q: t, why: (e as Error).message, rows: matching(t, 5) }); } setBusy(false); };
  const hand = async (t: string) => { const text = prompt(t, past(), false); setAway(t); const why = await bridge.ask(text); if (why) toast(why); };
  const take = (text: string) => { try { put({ q: away, a: read(text) }); setAway(''); setPaste(''); } catch (e) { toast((e as Error).message); } };
  const claudeBtn = (t: string) => direct ? <Btn icon="send" onClick={() => void far(t)}>Ask Claude</Btn> : <Btn icon="open" onClick={() => void hand(t)}>Ask Claude</Btn>;
  return <Sheet title="Ask" tall={!!now}>
    <form className="askbox" onSubmit={e => { e.preventDefault(); ask(q); }}><input id="ask" value={q} onChange={e => setQ(e.target.value)} placeholder={now ? 'Ask something else' : 'How do I add a new row?'} aria-label="Your question" enterKeyHint="send" autoComplete="off" /><Btn main icon="send" aria-label="Ask" disabled={!q.trim() || busy} /></form>
    <div className="said-list">
      {!now && <><p>Ask how to do something, or say what you want. You choose whether it’s done for you or shown step by step.</p><div className="q-chips">{EXAMPLES.map(e => <button key={e} className="tag" onClick={() => ask(e)}>{e}</button>)}</div></>}
      {now && <>
        <h2>{now.q}</h2>
        {busy && <div className="busy" role="status"><i />Claude is thinking<Btn small icon="close" onClick={() => stop.current?.abort()}>Stop</Btn></div>}
        {now.why && <p className="warn"><Icon id="warn" />{now.why}</p>}
        {now.a && <><p className="asked">{now.a.say}</p>{now.a.options.map((o, i) => <Plan key={i} o={o} />)}</>}
        {now.rows && !busy && (now.rows.length ? <><p>These settings match your words.</p><ul className="answers find-list">{now.rows.map(r => <Item key={r.k} r={r} />)}</ul></> : !now.why && <p>No setting matches those words.</p>)}
        {now.a?.from === 'here' && !away && <div className="row"><span className="hint">Meant something else?</span>{claudeBtn(now.q)}</div>}
        {now.rows && !busy && !away && <div className="row">{claudeBtn(now.q)}</div>}
        {away && <div className="plan"><h3>Your question is copied</h3><ul><li>{app ? 'Pick Claude, then send it. If the box there is empty, paste.' : 'Open Claude, paste, and send it.'}</li><li>Copy Claude’s whole reply</li><li>Come back here and paste it</li></ul>
          <div className="row">{app && <Btn main icon="clip" onClick={() => { const t = bridge.clip(); if (t) take(t); else toast('Copy Claude’s reply first.'); }}>Paste the reply</Btn>}<Btn icon="open" onClick={() => void hand(away)}>{app ? 'Open Claude again' : 'Copy again'}</Btn></div>
          {!app && <div className="row"><textarea id="reply" aria-label="Claude’s reply" rows={3} value={paste} onChange={e => setPaste(e.target.value)} placeholder="Paste the reply here" /><Btn main icon="check" disabled={!paste.trim()} onClick={() => take(paste)}>Use it</Btn></div>}</div>}
      </>}
      <div ref={end} />
    </div>
    <p className="hint"><Pic id="_keep" s={16} /> Common questions are answered here, offline. Asking Claude sends your question, this layout’s keys, your theme names and the settings that match.</p>
  </Sheet>;
}
