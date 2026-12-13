// file: scripts/manual/tree.mjs
// One page: frontmatter and MDX source to the JSON tree written under public/manual/pages.
import { readFileSync } from 'node:fs';
import { splitFrontmatter } from './walk.mjs';
import { parse } from './parse.mjs';
import { blocks } from './blocks.mjs';

export function buildPage(p, shared) {
  const src = readFileSync(p.file, 'utf8');
  const fm = splitFrontmatter(src, p.path);
  const ctx = { path: p.path, slugs: new Map(), sections: [], refs: new Set(), unsupported: shared.unsupported, links: shared.links };
  const body = blocks(parse(fm.body, p.file.endsWith('.mdx')).children, ctx);
  return { page: { path: p.path, title: fm.title, description: fm.description, order: fm.order, sections: ctx.sections, body }, refs: [...ctx.refs] };
}
