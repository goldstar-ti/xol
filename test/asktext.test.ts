import { describe, expect, it } from 'vitest';
import { blocks, inline, target } from '../src/ui/help/AskText';

describe('ask text', () => {
  it('splits paragraphs and lists', () => {
    const b = blocks('First line\nsame paragraph\n\n- one\n- two\n\n1. a\n2. b\n\nLast');
    expect(b.map(x => [x.kind, x.lines.length])).toEqual([['p', 1], ['ul', 2], ['ol', 2], ['p', 1]]);
    expect(b[0].lines[0].map(p => p.text).join('')).toBe('First line same paragraph');
  });
  it('finds links, code and bold inside a line', () => {
    expect(inline('See [Glide](page:typing/gestures#glide) and `x` then **now**.')).toEqual([
      { text: 'See ' }, { text: 'Glide', href: 'page:typing/gestures#glide' }, { text: ' and ' }, { text: 'x', code: true }, { text: ' then ' }, { text: 'now', bold: true }, { text: '.' },
    ]);
  });
  it('opens only help: and page: links inside the panel', () => {
    expect(target('help:setting:haptic_style')).toEqual({ help: 'setting:haptic_style' });
    expect(target('page:typing/gestures#glide')).toEqual({ page: 'typing/gestures#glide' });
    expect(target('javascript:alert(1)')).toBeNull();
    expect(target('help:')).toBeNull();
  });
  it('keeps raw HTML as text', () => expect(blocks('<img src=x onerror=alert(1)>')[0].lines[0][0].text).toBe('<img src=x onerror=alert(1)>'));
});
