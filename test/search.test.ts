import { describe, expect, it } from 'vitest';
import { index, search, stem, tokenize, type Chunk } from '../src/lib/search';

const c = (path: string, heading: string, text: string, anchor = path): Chunk => ({ path, anchor, title: 'Page', heading, text });
const chunks = [
  c('a', 'Unrelated', 'The picker lists many things. Colours and fonts are here. Colours appear again with a colour filter and the filter colours.'),
  c('b', 'Colours', 'A short note.'),
  c('c', 'Import a dictionary', 'Choose the file and confirm.'),
  c('d', 'Gestures', 'Glide typing follows your finger across the keys.'),
  c('e', '联想 输入', '候选词显示在键盘上方。'),
];
const ix = index(chunks);
const top = (q: string) => search(ix, q, 5).map(h => h.path);

describe('manual search', () => {
  it('ranks the heading above body text', () => expect(top('colours')[0]).toBe('b'));
  it('finds "dictionary" from "dictionaries"', () => expect(top('dictionaries')).toEqual(['c']));
  it('finds glide from the alias swipe', () => expect(top('swipe')).toEqual(['d']));
  it('returns nothing for a stop word alone', () => expect(top('the')).toEqual([]));
  it('indexes Han characters as singles and pairs', () => {
    expect(tokenize('联想输入')).toEqual(['联', '联想', '想', '想输', '输', '输入', '入']);
    expect(top('联想')).toEqual(['e']);
  });
  it('gives the same order for the same input', () => expect(search(ix, 'colours fonts keys', 5)).toEqual(search(index(chunks), 'colours fonts keys', 5)));
  it('stems light English endings', () => expect(['dictionaries', 'importing', 'colours', 'class'].map(stem)).toEqual(['dictionary', 'import', 'colour', 'class']));
  it('lists at most two sections of one page', () => {
    const many = index([1, 2, 3].map(i => c('p', 'Colours', 'colours', `a${i}`)));
    expect(search(many, 'colours', 5).length).toBe(2);
  });
});
