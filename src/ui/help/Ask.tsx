// The Ask tab of a help panel: the key form, or the threads, the conversation and the box to type in.
import { useState } from 'react';
import { capPrompt, sum, weekStart, weekly, type Usage } from '../../lib/askcost';
import { failure } from '../../lib/askerror';
import { useAsk } from '../../lib/askstore';
import { AskKey, AskSettings } from './AskKey';
import { AskSent } from './AskSent';
import { type Target } from './AskText';
import { AskThread } from './AskThread';

const when = (at: number) => new Date(at).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' });

export function Ask({ go }: { go(t: Target): void }) {
  const { key, model, cap, spent, threads, current, select, remove } = useAsk(), thread = threads.find(t => t.id === current) ?? null;
  const [text, setText] = useState(''), [live, setLive] = useState<string | null>(null), [asking, setAsking] = useState(''), [error, setError] = useState(''), [sent, setSent] = useState<unknown[] | null>(null), [over, setOver] = useState('');
  if (!key) return <AskKey />;
  const send = async (q: string) => {
    setOver(''); setError(''); setAsking(q); setLive(''); setText('');
    const used: Usage[] = [];
    try {
      const r = await (await import('../../lib/ask')).ask({ key, model, thread, question: q, onText: t => setLive(x => (x ?? '') + t), onUsage: u => used.push(u) });
      useAsk.getState().save(thread?.id ?? null, { q, a: r.text, cost: sum(model, r.usage), model, sent: r.bodies, note: r.note }, r.messages);
    } catch (e) {
      const now = new Date(), s = useAsk.getState().spent;
      useAsk.setState({ spent: { week: weekStart(now), usd: weekly(s, now) + sum(model, used) } });
      setError(failure(e)); setText(q);
    }
    setLive(null);
  };
  const start = () => { const q = text.trim(), p = capPrompt(weekly(spent, new Date()), cap); if (q && live === null) p ? setOver(p) : void send(q); };
  return <div className="xo-ask">
    <AskSettings />
    <details className="xo-ask-threads" open>
      <summary>Threads ({threads.length})</summary>
      <ul className="xo-mr-list">{threads.map(t => <li key={t.id}><button type="button" className="xo-mr-item" aria-current={t.id === current ? 'true' : undefined} onClick={() => select(t.id)}>{when(t.at)}: {t.title}</button></li>)}</ul>
      <div className="xo-ask-bar">
        <button type="button" className="wb-btn" disabled={!current} onClick={() => select(null)}>Start a new thread</button>
        <button type="button" className="wb-btn" disabled={!current} onClick={() => current && remove(current)}>Delete thread</button>
      </div>
    </details>
    <AskThread thread={thread} live={live} asking={asking} error={error} go={go} onSent={setSent} />
    {over && <div className="wb-alert" role="alert"><p>{over}</p><div className="xo-ask-bar"><button type="button" className="wb-btn wb-btn-primary" onClick={() => void send(text.trim())}>Send anyway</button><button type="button" className="wb-btn" onClick={() => setOver('')}>Cancel</button></div></div>}
    <div className="xo-ask-compose">
      <textarea className="wb-text" aria-label="Your question" placeholder="Ask a question" rows={2} value={text} onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); start(); } }} />
      <button type="button" className="wb-btn wb-btn-primary" disabled={!text.trim() || live !== null} onClick={start}>Send</button>
    </div>
    <AskSent sent={sent} onClose={() => setSent(null)} />
  </div>;
}
