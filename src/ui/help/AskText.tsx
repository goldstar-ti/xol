// Draws an Ask answer: paragraphs, bullet and numbered lists, `code`, **bold** and links. No Markdown library and no raw HTML; every piece is an element React builds.
// help:<id> and page:<path>#<anchor> open inside the panel; only wmkeyboard.pages.dev links open in a new tab; any other link is shown as plain text with its URL.
import type { ReactNode } from 'react';

export type Target = { help: string } | { page: string };
export type Piece = { text: string; code?: boolean; bold?: boolean; href?: string };
export type Blk = { kind: 'p' | 'ul' | 'ol'; lines: Piece[][] };

const INLINE = /\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g;
export function inline(s: string): Piece[] {
  const out: Piece[] = []; let at = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index > at) out.push({ text: s.slice(at, m.index) });
    out.push(m[1] ? { text: m[1], href: m[2] } : m[3] ? { text: m[3], code: true } : { text: m[4], bold: true });
    at = m.index + m[0].length;
  }
  return at < s.length ? [...out, { text: s.slice(at) }] : out;
}

export function blocks(text: string): Blk[] {
  const out: Blk[] = [];
  for (const line of text.split('\n')) {
    const t = line.trim(), li = /^(?:([-*])|\d+\.)\s+(.*)$/.exec(t), kind = li ? (li[1] ? 'ul' : 'ol') : 'p', last = out[out.length - 1];
    if (!t) { if (last) last.lines.length && out.push({ kind: 'p', lines: [] }); continue; }
    const piece = inline(li ? li[2] : t);
    if (last && last.kind === kind && (kind !== 'p' || last.lines.length)) kind === 'p' ? last.lines[0].push({ text: ' ' }, ...piece) : last.lines.push(piece);
    else if (last && last.kind === 'p' && !last.lines.length) { last.kind = kind; last.lines.push(piece); }
    else out.push({ kind, lines: [piece] });
  }
  return out.filter(b => b.lines.length);
}

export const target = (href: string): Target | null => href.startsWith('help:') && href.length > 5 ? { help: href.slice(5) } : href.startsWith('page:') && href.length > 5 ? { page: href.slice(5) } : null;

export const manual = (href: string) => { try { return new URL(href).origin === 'https://wmkeyboard.pages.dev'; } catch { return false; } };

function Part({ p, go }: { p: Piece; go(t: Target): void }): ReactNode {
  if (p.code) return <code className="xo-mt-code">{p.text}</code>;
  const body = p.bold ? <strong>{p.text}</strong> : p.text, t = p.href ? target(p.href) : null;
  if (t) return <button type="button" className="xo-mt-link" onClick={() => go(t)}>{body}</button>;
  if (p.href && manual(p.href)) return <a className="xo-mt-link" href={p.href} target="_blank" rel="noreferrer">{body}</a>;
  return p.href ? <>{body} ({p.href})</> : body;
}

export function AskText({ text, go }: { text: string; go(t: Target): void }) {
  return <div className="xo-ask-text">{blocks(text).map((b, i) => {
    const rows = b.lines.map((l, j) => l.map((p, k) => <Part key={`${j}.${k}`} p={p} go={go} />));
    return b.kind === 'p' ? <p key={i}>{rows[0]}</p>
      : b.kind === 'ul' ? <ul key={i} className="xo-mt-list">{rows.map((r, j) => <li key={j}>{r}</li>)}</ul>
      : <ol key={i} className="xo-mt-list" data-ordered>{rows.map((r, j) => <li key={j}>{r}</li>)}</ol>;
  })}</div>;
}
