// The reader's contents column: Concepts and Glossary first, then the manual's sections as collapsible groups of pages.
import { type Group } from '../../lib/manualnav';

type Props = { groups: Group[]; path: string; onGo(path: string): void };

export function ManualContents({ groups, path, onGo }: Props) {
  const item = (id: string, title: string) => <li key={id}><button className="xo-mr-item" aria-current={path === id ? 'page' : undefined} onClick={() => onGo(id)}>{title}</button></li>;
  return <nav className="xo-mr-toc" aria-label="Manual contents">
    <ul className="xo-mr-list">{item('@concepts', 'Concepts')}{item('@glossary', 'Glossary')}</ul>
    {groups.map(g => <details key={g.name} className="xo-mr-group" open={g.pages.some(p => p.path === path) || undefined}>
      <summary>{g.label}</summary>
      <ul className="xo-mr-list">{g.pages.map(p => item(p.path, p.title))}</ul>
    </details>)}
  </nav>;
}
