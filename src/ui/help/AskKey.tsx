// The Ask tab's key form (no key saved yet) and its settings (a key is saved): model, weekly cap, spend so far, Forget key.
import { useState } from 'react';
import { dollars, MODELS, PRICE_DATE, weekly } from '../../lib/askcost';
import { useAsk } from '../../lib/askstore';
import { Row } from '../wb';

export function AskKey() {
  const [v, set] = useState(''), save = () => v.trim() && useAsk.getState().setKey(v);
  return <div className="xo-ask-key">
    <p>Ask answers questions about WM Keyboard and the file you have open, using your own Anthropic API key. It sends your question, manual and help text, and the setting values it reads, to api.anthropic.com. API keys, passwords, tokens and any setting XOL does not recognise are never sent.</p>
    <p>Make a key only for XOL, in its own Console workspace with a spend limit. XOL keeps the key in this browser only, never in a session or a saved file.</p>
    <Row label="Anthropic API key"><input className="wb-text" type="password" autoComplete="off" spellCheck={false} aria-label="Anthropic API key" value={v} onChange={e => set(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()} /></Row>
    <div><button type="button" className="wb-btn wb-btn-primary" disabled={!v.trim()} onClick={save}>Save key</button></div>
  </div>;
}

export function AskSettings() {
  const { model, cap, spent, setModel, setCap, forget } = useAsk(), [now] = useState(() => new Date()), used = weekly(spent, now);
  return <details className="xo-ask-settings">
    <summary>Settings and spend: {dollars(used)} of {dollars(cap)} this week</summary>
    <Row label="Model"><select className="wb-select" aria-label="Model" value={model} onChange={e => setModel(e.target.value)}>{MODELS.map(m => <option key={m}>{m}</option>)}</select></Row>
    <Row label="Weekly cap in dollars"><input className="wb-text" type="number" min={0} step={1} aria-label="Weekly cap in dollars" value={cap} onChange={e => setCap(Number(e.target.value) || 0)} /></Row>
    <p className="wb-note">Costs use the price table dated {PRICE_DATE}. The week runs Monday to Sunday.</p>
    <div><button type="button" className="wb-btn wb-btn-danger" onClick={forget}>Forget key</button></div>
  </details>;
}
