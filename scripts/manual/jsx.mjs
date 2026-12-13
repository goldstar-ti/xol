// file: scripts/manual/jsx.mjs
// MDX components to named nodes that keep only their data props.
import { blocks } from './blocks.mjs';
import { inline, textOf } from './inline.mjs';
import { href } from './link.mjs';

export function unsupported(name, ctx) {
  ctx.unsupported.set(name, (ctx.unsupported.get(name) ?? 0) + 1);
  return { t: 'unsupported', name };
}

const attrs = n => Object.fromEntries(n.attributes.filter(a => a.type === 'mdxJsxAttribute' && (typeof a.value === 'string' || a.value === null)).map(a => [a.name, a.value ?? true]));
const COMMENT_SHOT = /^\s*\/\*\s*shot:\s*(\S+)\s*\*\/\s*$/;
const descend = n => [n, ...(n.children ?? []).flatMap(descend)];

function shot(props, ctx, frame = {}) {
  const id = props.id ?? frame.id;
  if (id) ctx.refs.add(id);
  const caption = frame.caption ?? props.caption;
  return { t: 'shot', ...(id && { id }), ...(props.alt && { alt: props.alt }), ...(caption && { caption }), side: Boolean(frame.side), ...(props.missing && { missing: true }) };
}

function frame(n, ctx) {
  const a = attrs(n);
  const kids = n.children.flatMap(descend);
  const real = kids.find(k => k.type === 'mdxJsxFlowElement' && k.name === 'Shot');
  const note = kids.find(k => k.type === 'mdxFlowExpression' && COMMENT_SHOT.test(k.value));
  const props = real ? attrs(real) : note ? { id: COMMENT_SHOT.exec(note.value)[1], missing: true } : { missing: true };
  return shot(props, ctx, { caption: a.caption, side: a.side });
}

export function jsx(n, ctx) {
  const a = attrs(n);
  const kids = n.children;
  switch (n.name) {
    case 'PhoneFrame': return frame(n, ctx);
    case 'Shot': return shot(a, ctx);
    case 'SettingsPath': return { t: 'settings-path', ...a };
    case 'kbd':
    case 'KeyCap': return { t: 'keycap', text: textOf({ c: inline(kids, ctx) }) };
    case 'Flavor': return { t: 'flavor', edition: a.edition };
    case 'Since': return { t: 'since', version: a.v };
    case 'Steps': return { t: 'steps', c: blocks(kids, ctx) };
    case 'Tabs': return { t: 'tabs', c: blocks(kids, ctx) };
    case 'TabItem': return { t: 'tab', label: a.label, c: blocks(kids, ctx) };
    case 'Card': return { t: 'card', title: a.title, c: blocks(kids, ctx) };
    case 'LinkCard': return { t: 'link-card', title: a.title, ...(a.description && { description: a.description }), href: href(a.href ?? '', ctx) };
    case 'CardGrid': return blocks(kids, ctx);
    case 'p': return { t: 'p', c: inline(kids.flatMap(k => (k.type === 'paragraph' ? k.children : [k])), ctx) };
    case 'br': return '\n';
    case 'a': return a.href ? { t: 'link', href: href(a.href, ctx), c: inline(kids, ctx) } : inline(kids, ctx);
    default: return unsupported(n.name ?? 'fragment', ctx);
  }
}
