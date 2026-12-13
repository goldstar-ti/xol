// file: scripts/manual/link.mjs
// Internal links become page:<path>#anchor; everything else stays as written.
export function href(url, ctx) {
  if (url.startsWith('#')) { ctx.links.add(`${ctx.path}${url}`); return `page:${ctx.path}${url}`; }
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  const [p, anchor] = url.split('#');
  const path = p.split('?')[0].replace(/^\/+|\/+$/g, '') || 'index';
  const to = `${path}${anchor ? `#${anchor}` : ''}`;
  ctx.links.add(to);
  return `page:${to}`;
}

export const slugify = s => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '').replace(/ /g, '-');

export function uniqueSlug(text, ctx) {
  const base = slugify(text);
  const n = ctx.slugs.get(base) ?? 0;
  ctx.slugs.set(base, n + 1);
  return n ? `${base}-${n}` : base;
}
