// file: scripts/manual/inline.mjs
// Inline mdast to plain nodes. A node is a string or { t, ... }.
import { jsx, unsupported } from './jsx.mjs';
import { href } from './link.mjs';

export const textOf = a => (typeof a === 'string' ? a : a.v ?? a.text ?? (a.c ? a.c.map(textOf).join('') : ''));

const merge = a => a.reduce((o, x) => { (typeof x === 'string' && typeof o.at(-1) === 'string' ? (o[o.length - 1] += x) : o.push(x)); return o; }, []);

function one(n, ctx) {
  switch (n.type) {
    case 'text': return n.value;
    case 'inlineCode': return { t: 'icode', v: n.value };
    case 'strong': return { t: 'strong', c: inline(n.children, ctx) };
    case 'emphasis': return { t: 'em', c: inline(n.children, ctx) };
    case 'delete': return { t: 'del', c: inline(n.children, ctx) };
    case 'break': return '\n';
    case 'link': return { t: 'link', href: href(n.url, ctx), c: inline(n.children, ctx) };
    case 'mdxJsxTextElement': return jsx(n, ctx);
    case 'mdxTextExpression': return /^\s*\/\*[\s\S]*\*\/\s*$/.test(n.value) ? [] : unsupported('{expression}', ctx);
    default: return unsupported(n.type, ctx);
  }
}

export const inline = (nodes, ctx) => merge(nodes.flatMap(n => one(n, ctx)));
