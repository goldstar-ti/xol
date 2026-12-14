// No intrinsic element carries a `title` attribute: the browser tooltip is replaced by the help layer's quick label (data-tip).
// Parses with the TypeScript 7 compiler API (typescript/unstable), which the repo already depends on.
import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { API } from 'typescript/unstable/sync';
import { isJsxAttribute, isJsxOpeningElement, isJsxSelfClosingElement } from 'typescript/unstable/ast/is';
import type { Node } from 'typescript/unstable/ast';
import { expect, test } from 'vitest';

const files = (dir: string): string[] => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : p.endsWith('.tsx') ? [p] : []; });

test('no src/**/*.tsx file sets a title attribute on a lowercase JSX element', () => {
  const api = new API({ cwd: process.cwd() }), found: string[] = [];
  try {
    const project = api.updateSnapshot({ openProject: 'tsconfig.app.json' }).getProjects()[0];
    for (const f of files('src')) {
      const sf = project.program.getSourceFile(resolve(f));
      if (!sf) { found.push(`${f}: not in the project, so it was not checked`); continue; }
      const visit = (n: Node) => {
        if (isJsxOpeningElement(n) || isJsxSelfClosingElement(n)) {
          const tag = n.tagName.getText();
          if (/^[a-z]/.test(tag)) for (const a of n.attributes.properties) if (isJsxAttribute(a) && a.name.getText() === 'title') {
            const at = a.pos + (sf.text.slice(a.pos).match(/^\s*/)?.[0].length ?? 0);
            found.push(`${f}:${sf.text.slice(0, at).split('\n').length} <${tag} title>`);
          }
        }
        n.forEachChild(visit);
      };
      visit(sf);
    }
  } finally { api.close(); }
  expect(found).toEqual([]);
});
