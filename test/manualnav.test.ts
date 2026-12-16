import { describe, expect, it } from 'vitest';
import { glossary, groups, homeOf, pieces, ref, snippet, unref, type Entry } from '../src/lib/manualnav';
import { queryTerms } from '../src/lib/search';

const e = (path: string, title: string, order?: number): Entry => ({ path, title, sections: [], order });
const idx = [e('emoji/gifs', 'GIFs', 3), e('index', 'Welcome', 1), e('emoji/overview', 'Emoji', 1), e('addons/b', 'Beta', 2), e('addons/a', 'Alpha', 2), e('addons/z', 'Zeta', 1)];

describe('manual navigation', () => {
  it('groups pages by first segment, the home page first, each by order then title', () => {
    const g = groups(idx);
    expect(g.map(x => x.name)).toEqual(['index', 'addons', 'emoji']);
    expect(g[0].label).toBe('Start here');
    expect(g[1].pages.map(p => p.path)).toEqual(['addons/z', 'addons/a', 'addons/b']);
    expect(g[2].pages.map(p => p.path)).toEqual(['emoji/overview', 'emoji/gifs']);
  });
  it('finds the home page, else the first', () => { expect(homeOf(idx)).toBe('index'); expect(homeOf(idx.slice(2))).toBe('emoji/overview'); expect(homeOf([])).toBeUndefined(); });
  it('writes and reads a path with an anchor', () => { expect(ref('a/b', 'x')).toBe('a/b#x'); expect(unref('a/b#x')).toEqual(['a/b', 'x']); expect(unref('a/b')).toEqual(['a/b', '']); });
  it('marks the matched words by range around the first match', () => {
    const text = `${'word '.repeat(40)}Turn on glide typing to type by swipe. ${'more '.repeat(40)}`;
    const s = snippet(text, queryTerms('glide'), 60);
    expect(s.text.startsWith('… ')).toBe(true);
    expect(s.text.endsWith(' …')).toBe(true);
    expect(s.marks.map(([a, b]) => s.text.slice(a, b))).toEqual(['glide', 'swipe']);
    expect(pieces(s).filter(p => p.mark).map(p => p.t)).toEqual(['glide', 'swipe']);
  });
  it('gives a plain start when nothing matches', () => expect(snippet('Short text.', ['zzz'], 40)).toEqual({ text: 'Short text.', marks: [] }));
  it('filters the glossary by a term or a shared word, A to Z', () => {
    const g = [{ term: 'Suggestion bar', meaning: 'x' }, { term: 'Glide typing', meaning: 'y' }, { term: 'Bar', meaning: 'z' }];
    expect(glossary(g, '').map(x => x.term)).toEqual(['Bar', 'Glide typing', 'Suggestion bar']);
    expect(glossary(g, 'bar').map(x => x.term)).toEqual(['Bar', 'Suggestion bar']);
    expect(glossary(g, 'swipe').map(x => x.term)).toEqual(['Glide typing']);
  });
});
