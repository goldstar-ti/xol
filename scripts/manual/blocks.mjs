// file: scripts/manual/blocks.mjs
// Block mdast to plain nodes, including Starlight asides (:::note and friends).
import { inline, textOf } from './inline.mjs';
import { jsx, unsupported } from './jsx.mjs';
import { uniqueSlug } from './link.mjs';

const PHRASING = new Set(['text', 'inlineCode', 'strong', 'emphasis', 'delete', 'link', 'break', 'mdxJsxTextElement', 'mdxTextExpression']);

function one(n, ctx) {
  switch (n.type) {
    case 'paragraph': return { t: 'p', c: inline(n.children, ctx) };
    case 'heading': {
      const c = inline(n.children, ctx);
      const id = uniqueSlug(textOf({ c }), ctx);
      ctx.sections.push({ id, depth: n.depth, heading: textOf({ c }) });
      return { t: 'h', d: n.depth, id, c };
    }
    case 'list': return { t: 'list', ordered: Boolean(n.ordered), c: n.children.map(li => ({ t: 'li', c: blocks(li.children, ctx) })) };
    case 'code': return { t: 'code', ...(n.lang && { lang: n.lang }), v: n.value };
    case 'blockquote': return { t: 'quote', c: blocks(n.children, ctx) };
    case 'thematicBreak': return { t: 'hr' };
    case 'table': {
      const [head, ...rows] = n.children.map(r => r.children.map(c => inline(c.children, ctx)));
      return { t: 'table', align: n.align.map(a => a ?? 'left'), head, rows };
    }
    case 'mdxJsxFlowElement': return jsx(n, ctx);
    case 'mdxFlowExpression': {
      const m = /^\s*\/\*\s*shot:\s*(\S+)\s*\*\/\s*$/.exec(n.value);
      if (m) { ctx.refs.add(m[1]); return { t: 'shot', id: m[1], side: false, missing: true }; }
      return /^\s*\/\*[\s\S]*\*\/\s*$/.test(n.value) ? [] : unsupported('{expression}', ctx);
    }
    case 'mdxjsEsm': return [];
    default: return unsupported(n.type, ctx);
  }
}

const closes = c => {
  const last = c.at(-1);
  if (typeof last !== 'string' || !/(^|\n):::\s*$/.test(last)) return false;
  const rest = last.replace(/\n?:::\s*$/, '');
  rest ? (c[c.length - 1] = rest) : c.pop();
  return true;
};

function aside(arr, i) {
  const p = arr[i];
  const m = /^:::(\w+)/.exec(p.c[0]);
  const at = p.c.findIndex(x => typeof x === 'string' && x.includes('\n'));
  const cut = at < 0 ? p.c.length : at;
  const head = p.c.slice(0, cut + 1).map((x, k) => (k === cut ? x.slice(0, x.indexOf('\n')) : x));
  head[0] = head[0].slice(m[0].length);
  const title = textOf({ c: head }).replace(/^\[|\]$/g, '');
  const first = at < 0 ? [] : [p.c[at].slice(p.c[at].indexOf('\n') + 1), ...p.c.slice(at + 1)].filter(x => x !== '');
  const body = [];
  let done = closes(first);
  if (first.length) body.push({ t: 'p', c: first });
  while (!done && ++i < arr.length) {
    const b = arr[i];
    done = b.t === 'p' && closes(b.c);
    if (b.t !== 'p' || b.c.length) body.push(b);
  }
  return [{ t: 'aside', kind: m[1], ...(title && { title }), c: body }, i];
}

export function blocks(nodes, ctx) {
  const out = [];
  let run = [];
  const flush = () => { if (run.length) out.push({ t: 'p', c: inline(run, ctx) }); run = []; };
  for (const n of nodes) {
    if (PHRASING.has(n.type)) { run.push(n); continue; }
    flush();
    out.push(...[one(n, ctx)].flat());
  }
  flush();
  const grouped = [];
  for (let i = 0; i < out.length; i++) {
    if (out[i].t === 'p' && typeof out[i].c[0] === 'string' && /^:::\w+/.test(out[i].c[0])) { const [a, j] = aside(out, i); grouped.push(a); i = j; } else grouped.push(out[i]);
  }
  return grouped;
}
