import { readdirSync, readFileSync } from 'node:fs';
import { produce } from 'immer';
import { beforeEach, describe, expect, it } from 'vitest';
import { imageProblem, toUrl } from '../src/lib/assets';
import { clamp, invalid, read, reset, write } from '../src/lib/preview';
import type { Theme } from '../src/lib/types';
import { settle, typedText } from '../src/ui/Field';
import { loadFavs } from '../src/ui/SettingsBrowser';
import { ARROWS } from '../src/ui/wb';
import { FIELDS as PHOTO } from '../src/ui/widgets/BackgroundImage';
import { FIELDS as DECALS } from '../src/ui/widgets/Decals';
import { tabAfter } from '../src/ui/widgets/PanelHeights';
import { stopKey } from '../src/ui/widgets/Stops';
import { withAlpha } from '../src/ui/widgets/looks';

const src = (f: string) => readFileSync(f, 'utf8');
const theme = (o: object = {}) => ({ id: 't', name: 'T', keyOverrides: {}, assets: {}, decals: null, backgroundImageBase64: null, backgroundImageLandscapeBase64: null, ...o }) as unknown as Theme;

describe('a card reset clears what its card wrote', () => {
  it('lists the base64 photo fields, so a lone photo enables the reset and the reset removes it', () => {
    expect(PHOTO).toEqual(expect.arrayContaining(['theme.backgroundImageBase64', 'theme.backgroundImageLandscapeBase64']));
    const t = theme({ backgroundImageLandscapeBase64: 'iVBORw0KGgo=' }), d = { settings: {} };
    expect(PHOTO.filter(f => read(d, f, { theme: t }).from === 'yours')).toEqual(['theme.backgroundImageLandscapeBase64']);
    expect(produce(t, x => { reset(d, PHOTO, { theme: x }); }).backgroundImageLandscapeBase64).toBeNull();
  });
  it('deletes every decal image with the decals, and no other asset', () => {
    const t = theme({ decals: [{ id: 'd1' }, { id: 'd2' }], assets: { 'decal:d1': 'a', 'decal:d2': 'b', popupTexture: 'c' } });
    const out = produce(t, x => { reset({ settings: {} }, DECALS, { theme: x }); });
    expect(out.decals).toBeNull();
    expect(out.assets).toEqual({ popupTexture: 'c' });
  });
});

describe('a number box can be typed into', () => {
  it('keeps typed text as a draft and commits what settles, so 100 reaches a field with a minimum of 25', () => {
    expect(['insertText', 'deleteContentBackward', 'insertFromPaste'].map(inputType => typedText({ inputType }))).toEqual([true, true, true]);
    expect([typedText({}), typedText({ inputType: undefined })]).toEqual([false, false]);
    expect([settle('', true), settle('100', true), settle('2.6', true), settle('2.6', false), settle('-', true)]).toEqual([null, 100, 3, 2.6, undefined]);
    expect(clamp('trackpad_pointer_speed', 1)).toBe(25);   // what committing the first keystroke did
    expect(produce({ settings: {} as Record<string, any> }, d => { write(d, 'trackpad_pointer_speed', settle('100', true)); }).settings.trackpad_pointer_speed.value).toBe(100);
  });
  it('wires the number input through the draft', () => { expect(src('src/ui/Field.tsx')).toMatch(/<NumBox[^>]*\n?[^>]*onChange=\{onChange\}/); expect(src('src/ui/Field.tsx')).toMatch(/typedText\(e\.nativeEvent/); });
});

const files = (dir: string) => readdirSync(dir, { recursive: true }).map(String).filter(f => /\.tsx?$/.test(f)).map(f => `${dir}/${f}`);
describe('one write path', () => {
  // A line that stores into a setting or a theme field. Only src/lib/preview.ts may; every card reaches it through write and reset.
  const store = /(\bd\.settings\[[^\]]+\]|\bd\.themes\[[^\]]+\](\.\w+)?\[[^\]]+\])\s*(\?\?|\|\||&&)?=[^=]|delete\s+d\.settings\[/;
  // Exempt: ThemeEditor makes the empty override object for a key before `write` puts the value in it; that object is not a preview field.
  const exempt = /keyOverrides\[l\] \?\?= \{\} \}\)/;
  it('has no assignment to d.settings[ or d.themes[..][..] under src/ui', () => {
    expect(files('src/ui').flatMap(f => src(f).split('\n').flatMap((l, i) => store.test(l) && !exempt.test(l) ? [`${f}:${i + 1} ${l.trim().slice(0, 80)}`] : []))).toEqual([]);
  });
  it('sees the old settings write', () => { expect(store.test("s.edit(d => { d.settings[r.k] = { type: 'int', value: v }; })")).toBe(true); });
  it('refuses a stringSet that is not a list of text, and a number that is not a number', () => {
    expect(invalid('board_corners', 'TOP_LEFT')).toMatch(/JSON list/);
    expect(invalid('board_corners', ['TOP_LEFT'])).toBeNull();
    expect(invalid('board_corner_top', 'x')).toMatch(/number/);
    expect(produce({ settings: {} as Record<string, any> }, d => { write(d, 'board_corners', [1, 2]); }).settings).toEqual({});
  });
});

describe('gapped ranges', () => {
  it('snaps a value between 0 and the lowest the phone takes', () => {
    expect([10, 249, 250, 400, 500, 900].map(v => clamp('voice_silence_stop_ms', v))).toEqual([0, 0, 500, 500, 500, 900]);
    expect([2, 3, 5, 6].map(v => clamp('emoji_grid_columns', v))).toEqual([0, 5, 5, 6]);
    expect([0, 1, 2, 3].map(v => clamp('launcher_grid_columns', v))).toEqual([0, 0, 3, 3]);
    expect([-4, 11, 12].map(v => clamp('toolbar_second_row_height', v))).toEqual([0, 0, 24]);
  });
});

describe('the incognito tint', () => {
  it('keeps its colour at alpha 0, and only a reset clears it', () => {
    const c = 0xFF785AC8, zero = withAlpha(c, 0), back = withAlpha(zero, 1);
    expect(zero).toBe(0x00785AC8); expect(back).toBe(c);
    const d = produce({ settings: {} as Record<string, any> }, x => { write(x, 'incognito_tint', zero); });
    expect(d.settings.incognito_tint.value).toBe(0x00785AC8);
    expect(src('src/ui/widgets/Shades.tsx')).not.toMatch(/v === 0 \? null/);
  });
});

describe('keyboard reach', () => {
  // A control a pointer can use must be a button, or a keyboard cannot reach it. Exempt: the board (it has its own arrow keys), a drawing area (data-draw),
  // a key on that board, a card's z-order raise on any press, which is not a control, and a card's title bar: its grip button is the keyboard form.
  const exempt = /xo-board|data-draw|"xo-key"|xo-widget|wb-card-bar/;
  const bad = (code: string) => [...code.matchAll(/onPointerDown/g)].flatMap(m => {
    const before = code.slice(0, m.index), at = before.lastIndexOf('<'), tag = /^<([a-z][\w]*)/.exec(code.slice(at))?.[1];
    return tag && tag !== 'button' && !exempt.test(code.slice(at, m.index! + 400)) ? [tag] : [];
  });
  it('has no onPointerDown on anything but a button, the board, a drawing area or a card', () => {
    expect(files('src').flatMap(f => bad(src(f)).map(t => `${f}: <${t}>`))).toEqual([]);
  });
  it('sees a sticker that is only an image', () => { expect(bad('<img className="xo-decal" alt="s" onPointerDown={() => pick(j)} />')).toEqual(['img']); });
  it('adds a stop beside the focused one and removes it, never below two', () => {
    expect(stopKey([1, 3], 0, 'Insert')).toHaveLength(3);
    expect(stopKey([1, 3], 1, '+')).toHaveLength(3);
    expect(stopKey([1, 2, 3], 1, 'Delete')).toEqual([1, 3]);
    expect(stopKey([1, 3], 0, 'Delete')).toEqual([1, 3]);
    expect([stopKey([1, 3], 0, 'a'), stopKey([1, 3], -1, 'Delete')]).toEqual([null, null]);
  });
  it('moves the panel tabs with Left and Right and wraps', () => {
    expect([tabAfter(0, 'ArrowRight'), tabAfter(4, 'ArrowRight'), tabAfter(0, 'ArrowLeft'), tabAfter(2, 'Tab')]).toEqual([1, 0, 4, 2]);
    expect(Object.keys(ARROWS)).toHaveLength(4);
  });
});

describe('image files', () => {
  const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]);
  it('takes a picture by its first bytes and refuses the rest, naming the file', () => {
    expect(imageProblem('a.png', 100, PNG)).toBeNull();
    expect(imageProblem('notes.txt', 100, new TextEncoder().encode('hello world!'))).toBe('notes.txt is not a PNG, JPEG, GIF or WebP picture. Choose another file.');
    expect(imageProblem('big.png', 10 * 1048576 + 1, PNG)).toMatch(/^big\.png is over 10 MB/);
  });
  it('no longer calls an unknown file a PNG', () => { expect(toUrl('AAAA')).not.toMatch(/image\/png/); });
});

describe('small faults', () => {
  beforeEach(() => { (globalThis as any).localStorage = { getItem: () => store, setItem: () => {} }; });
  let store: string | null = null;
  it('reads favourites only as a list of text', () => {
    for (const [v, want] of [['["a","b"]', ['a', 'b']], ['{"a":1}', []], ['"x"', []], ['[1,2]', []], ['null', []], ['{nope', []], [null, []]] as const) { store = v; expect(loadFavs()).toEqual(want); }
  });
  it('closes a drag whose handle unmounts', () => { expect(src('src/ui/wb.tsx')).toMatch(/useEffect\(\(\) => \(\) => \{ if \(last\.current\) useStore\.getState\(\)\.endDrag\(\)/); });
});
