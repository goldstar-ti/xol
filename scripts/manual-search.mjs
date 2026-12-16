// file: scripts/manual-search.mjs
// Cuts the manual's page trees into one chunk per `##`/`###` section for the reader's search. Pure: trees in, chunks out.
const BLOCK = new Set(['list', 'steps', 'aside', 'quote', 'table', 'card', 'tab', 'tabs', 'link-card', 'code', 'hr']);
const text = n => {
  if (typeof n === 'string') return n;
  const own = n.t === 'shot' ? n.alt : n.t === 'settings-path' ? n.path : n.t === 'keycap' ? n.text : n.t === 'link-card' ? `${n.title} ${n.description ?? ''}` : n.t === 'card' ? n.title : n.t === 'tab' ? n.label : n.t === 'aside' ? n.title : n.v;
  const cells = n.t === 'table' ? [...n.head, ...n.rows.flat()].flat() : [];
  return [own, ...(n.c ?? []).map(text), ...cells.map(text)].filter(Boolean).join(BLOCK.has(n.t) ? ' ' : '');
};
const plain = ns => ns.map(text).join(' ').replace(/\s+/g, ' ').trim();

export function chunksOf(page) {
  const out = [], cut = n => typeof n !== 'string' && n.t === 'h' && (n.d === 2 || n.d === 3);
  let cur = { anchor: '', heading: '', body: [] };
  const end = () => { const t = plain(cur.body); if (t || cur.anchor) out.push({ path: page.path, anchor: cur.anchor, title: page.title, heading: cur.heading, text: t }); };
  for (const n of page.body) {
    if (cut(n)) { end(); cur = { anchor: n.id, heading: plain(n.c ?? []), body: [] }; } else cur.body.push(n);
  }
  end();
  return out.length ? out : [{ path: page.path, anchor: '', title: page.title, heading: '', text: '' }];
}

export const searchIndex = pages => ({ version: 1, chunks: [...pages].sort((a, b) => (a.path < b.path ? -1 : 1)).flatMap(chunksOf) });
