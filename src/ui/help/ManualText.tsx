// Draws a P8.1 manual page tree, or one section of it, as plain elements. The text is never altered. Group C's reader reuses it.
import { useEffect, useState, type ReactNode } from 'react';
import { loadPage, loadShots, sectionOf, type MNode, type Shot } from '../../lib/help';
import { Tag } from '../wb';

export type Go = (page: string, anchor: string) => void;
type Ctx = { shots?: Map<string, Shot>; dark: boolean; go?: Go };
type N = Exclude<MNode, string>;

const isDark = () => document.documentElement.dataset.theme?.includes('dark') ?? false;
export function useDark() {
  const [dark, set] = useState(isDark);
  useEffect(() => { const o = new MutationObserver(() => set(isDark())); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); return () => o.disconnect(); }, []);
  return dark;
}
export function useShots() {
  const [shots, set] = useState<Map<string, Shot>>();
  useEffect(() => { void loadShots().then(set); }, []);
  return shots;
}

function ShotFig({ n, c }: { n: N; c: Ctx }) {
  const s = c.shots?.get(n.id);
  if (!s || n.missing) return <figure className="xo-mt-shot"><figcaption>{n.alt} This screenshot is not in the manual yet.</figcaption></figure>;
  return <figure className="xo-mt-shot" style={{ width: s.width }}>
    <img src={`${import.meta.env.BASE_URL}manual/shots/${s.files[c.dark ? 'dark' : 'light']}`} width={s.width} height={s.height} alt={n.alt} loading="lazy" />
    {n.caption && <figcaption>{n.caption}</figcaption>}
  </figure>;
}

function Link({ n, c, kids }: { n: N; c: Ctx; kids: ReactNode }) {
  const m = /^page:([^#]*)#?(.*)$/.exec(n.href ?? '');
  if (m) return <button className="wb-name xo-mt-link" onClick={() => c.go?.(m[1], m[2])}>{kids}</button>;
  return <a className="xo-mt-link" href={n.href} target="_blank" rel="noreferrer">{kids}</a>;
}

function node(n: MNode, k: number, c: Ctx): ReactNode {
  if (typeof n === 'string') return n;
  const kids = (xs: MNode[] = n.c) => xs.map((x, i) => node(x, i, c));
  switch (n.t) {
    case 'p': return <p key={k}>{kids()}</p>;
    case 'strong': return <strong key={k}>{kids()}</strong>;
    case 'em': return <em key={k}>{kids()}</em>;
    case 'icode': return <code key={k} className="xo-mt-code">{n.v}</code>;
    case 'keycap': return <kbd key={k} className="xo-mt-key">{n.text}</kbd>;
    case 'h': { const H = `h${Math.min(6, n.d + 1)}` as 'h3'; return <H key={k} className="xo-mt-h" data-anchor={n.id}>{kids()}</H>; }
    case 'link': return <Link key={k} n={n} c={c} kids={kids()} />;
    case 'list': { const L = n.ordered ? 'ol' : 'ul'; return <L key={k} className="xo-mt-list" data-ordered={n.ordered || undefined}>{kids()}</L>; }
    case 'li': return <li key={k}>{kids()}</li>;
    case 'steps': return <div key={k}>{kids()}</div>;
    case 'settings-path': return <span key={k} className="xo-mt-path">{n.path}</span>;
    case 'aside': return <aside key={k} className={n.kind === 'danger' || n.kind === 'caution' ? 'wb-alert wb-alert-error' : 'wb-alert'}><span className="wb-alert-title">{n.title ?? n.kind}</span>{kids()}</aside>;
    case 'quote': return <blockquote key={k} className="xo-mt-quote">{kids()}</blockquote>;
    case 'code': return <pre key={k} className="xo-mt-pre"><code>{n.v}</code></pre>;
    case 'table': return <table key={k} className="xo-mt-table"><thead><tr>{n.head.map((h: MNode[], i: number) => <th key={i} style={{ textAlign: n.align[i] }}>{kids(h)}</th>)}</tr></thead>
      <tbody>{n.rows.map((r: MNode[][], i: number) => <tr key={i}>{r.map((x, j) => <td key={j} style={{ textAlign: n.align[j] }}>{kids(x)}</td>)}</tr>)}</tbody></table>;
    case 'card': return <section key={k} className="xo-mt-card"><h4 className="xo-mt-h">{n.title}</h4>{kids()}</section>;
    case 'link-card': return <div key={k} className="xo-mt-card"><Link n={n} c={c} kids={n.title} /><span>{n.description}</span></div>;
    case 'tabs': return <div key={k} className="xo-mt-tabs">{kids()}</div>;
    case 'tab': return <section key={k} className="xo-mt-card"><h4 className="xo-mt-h">{n.label}</h4>{kids()}</section>;
    case 'flavor': return <Tag key={k}>{n.edition} build</Tag>;
    case 'since': return <Tag key={k}>Since {n.version}</Tag>;
    case 'shot': return <ShotFig key={k} n={n} c={c} />;
    default: return <span key={k} className="wb-tag">{n.name ?? n.t}</span>;
  }
}

// Each shot sits beside the text before it, and drops under it when the panel is too narrow for both.
export function ManualText({ nodes, shots, dark, go }: { nodes: MNode[]; shots?: Map<string, Shot>; dark: boolean; go?: Go }) {
  const c = { shots, dark, go }, groups: { text: MNode[]; pics: N[] }[] = [{ text: [], pics: [] }];
  for (const n of nodes) {
    const g = groups[groups.length - 1];
    if (typeof n !== 'string' && n.t === 'shot') g.pics.push(n);
    else if (g.pics.length) groups.push({ text: [n], pics: [] });
    else g.text.push(n);
  }
  return <div className="xo-mt">{groups.map((g, i) => <div key={i} className="xo-mt-row">
    {g.text.length > 0 && <div className="xo-mt-text">{g.text.map((n, j) => node(n, j, c))}</div>}
    {g.pics.map((n, j) => <ShotFig key={j} n={n} c={c} />)}
  </div>)}</div>;
}

export function ManualRef({ page, anchor, go }: { page: string; anchor: string; go?: Go }) {
  const [tree, set] = useState<MNode[]>(), shots = useShots(), dark = useDark();
  useEffect(() => { void loadPage(page).then(p => set(p ? sectionOf(p.body, anchor) : [])); }, [page, anchor]);
  if (!tree) return <p className="wb-intro">Loading the manual text.</p>;
  if (!tree.length) return <p className="wb-intro">The manual section {page}#{anchor} was not found. Rebuild the manual pages and reload.</p>;
  return <ManualText nodes={tree} shots={shots} dark={dark} go={go} />;
}
