// One conversation: each question, its answer, what it cost and the link to What was sent. The answer being streamed now shows below them.
import { useMemo } from 'react';
import { offersOf } from '../../lib/askchange';
import { dollars } from '../../lib/askcost';
import type { Thread } from '../../lib/askstore';
import { Offers } from './AskChanges';
import { AskText, type Target } from './AskText';

type Props = { thread: Thread | null; live: string | null; asking: string; error: string; go(t: Target): void; onSent(sent: unknown[]): void };

export function AskThread({ thread, live, asking, error, go, onSent }: Props) {
  const offers = useMemo(() => offersOf(thread?.messages ?? []), [thread]);
  return <div className="xo-ask-thread" role="log" aria-label="Conversation">
    {!thread && live === null && <p className="wb-empty">Ask about a setting, a key or a screen in WM Keyboard. Open a file first to ask about your own values.</p>}
    {thread?.turns.map((t, i) => <div key={i} className="xo-ask-turn">
      <p className="xo-ask-q">{t.q}</p>
      <AskText text={t.a || 'No answer came back.'} go={go} />
      <Offers offers={offers[i] ?? []} />
      {t.note && <p className="wb-alert wb-alert-error">{t.note}</p>}
      <p className="xo-ask-meta">Cost {dollars(t.cost)} <button type="button" className="xo-mt-link" onClick={() => onSent(t.sent)}>What was sent</button></p>
    </div>)}
    {live !== null && <div className="xo-ask-turn" aria-busy="true"><p className="xo-ask-q">{asking}</p>{live ? <AskText text={live} go={go} /> : <p className="wb-note">Looking it up</p>}</div>}
    {error && <p className="wb-alert wb-alert-error" role="alert">{error}</p>}
  </div>;
}
