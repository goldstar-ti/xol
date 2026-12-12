import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = 'src/styles';
const files = (re: RegExp) => readdirSync(DIR).filter(f => re.test(f)).map(f => [`${DIR}/${f}`, readFileSync(`${DIR}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')] as const);
// Every line of the file that holds `bad`, as "file:line text".
const hits = (re: RegExp, bad: RegExp, drop?: RegExp) => files(re).flatMap(([f, css]) =>
  css.split('\n').flatMap((line, i) => { const rest = drop ? line.replace(drop, '') : line; return bad.test(rest) ? [`${f}:${i + 1} ${line.trim().slice(0, 90)}`] : []; }));

describe('Workbench and app CSS', () => {
  it('has files to check', () => { expect(files(/^wb-.*\.css$/).length).toBeGreaterThan(2); expect(files(/^app-.*\.css$/).length).toBeGreaterThan(3); });
  it('has no raw px value outside a custom property definition', () => {
    expect(hits(/^(wb|app)-.*\.css$/, /\d(px)\b/, /--[\w-]+\s*:[^;}]*/g)).toEqual([]);
  });
  it('has no ng- selector or --nb- token in an app file', () => {
    expect(hits(/^app-.*\.css$/, /\.ng-|--nb-/)).toEqual([]);
  });
});
