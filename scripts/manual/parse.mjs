// file: scripts/manual/parse.mjs
// Markdown and MDX source to mdast, at sync time only.
import { fromMarkdown } from 'mdast-util-from-markdown';
import { mdxjs } from 'micromark-extension-mdxjs';
import { mdxFromMarkdown } from 'mdast-util-mdx';
import { gfm } from 'micromark-extension-gfm';
import { gfmFromMarkdown } from 'mdast-util-gfm';

export const parse = (src, mdx) => fromMarkdown(src, {
  extensions: mdx ? [mdxjs(), gfm()] : [gfm()],
  mdastExtensions: mdx ? [mdxFromMarkdown(), gfmFromMarkdown()] : [gfmFromMarkdown()],
});
