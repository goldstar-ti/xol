// Make a theme: choose one, two or three colours, or a picture, and the rest is worked out. The keyboard at the foot of the screen wears it as you go.
import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { bridge, events, type Credit, type Found } from './bridge';
import { Btn, Icon, Seg, Slider } from './bits';
import { ARTS, draw, H, url, W } from './core/art';
import { css, hex } from './core/colour';
import { build, called, castOf, fromPixels, HARMONIES, lch, light, over, paler, ROLES, solid, suits, title, trio, type Harmony, type Look, type Made, type Make, type Picks, type Role, type Trio, type Under } from './core/mix';
import { boardSkin, skin } from './core/shapes';
import { useStore } from './core/store';
import type { Key, Theme } from './core/types';
import { BLANK_KEY } from './data/key.fields';
import { Pic } from './settings';
import { making, save, show, st, toast, ui } from './state';
import { Picker, SHAPES } from './theme';

type Photo = { src: string; credit?: Credit; colours: number[] };
const SOURCES: Record<string, string> = { unsplash: 'Unsplash', pexels: 'Pexels', commons: 'Wikimedia Commons' };
type View = 'blend' | 'colour' | 'back' | 'keys';
export type Recipe = { picks: Picks; mix: string; dark: boolean; power: number; seed: number; art: string; turn: number; photo: Photo | null; blur: number; dim: number; up: number; make: Make };
type S = Recipe & { view: View; role: Role; past: Recipe[]; finding: boolean; keeping: boolean; set(p: Partial<S>): void; step(p: Partial<Recipe>): void };
const FRESH: Recipe = { picks: { back: 0xff7fffd4 }, mix: 'near', dark: false, power: 1, seed: 178, art: 'none', turn: 1, photo: null, blur: 6, dim: 0.2, up: 0.5, make: { shape: 'ROUNDED', radius: 10, body: 1, edge: 'auto', strong: false } };
const RECIPE = Object.keys(FRESH) as (keyof Recipe)[], bare = (s: Recipe) => Object.fromEntries(RECIPE.map(k => [k, s[k]])) as Recipe;
export const useMake = create<S>((set, get) => ({ ...FRESH, view: 'blend', role: 'back', past: [], finding: false, keeping: false, set: p => set(p), step: p => set({ ...p, past: [...get().past, bare(get())].slice(-40) }) }));
export const recipe = () => bare(useMake.getState());
export const recall = (r: unknown) => { const o = r as Recipe; if (o && typeof o === 'object' && o.picks && o.make && HARMONIES.some(h => h.id === o.mix)) useMake.setState({ ...FRESH, ...bare(o), past: [] }); };
making.recipe = recipe; making.recall = recall;
const mk = () => useMake.getState();

// ---- the picture behind the keys: cropped to the keyboard's shape, blurred, and read for how dark and light it gets
type Shot = { url: string; tones: number[]; body: string };
const shots = new Map<string, Shot>();
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That picture can’t be read. Try another.')); i.src = src; });
const paper = (w: number, h: number) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })!] as const; };
export async function shoot(src: string, blur: number, up: number): Promise<Shot> {
  const key = `${src.length}:${src.slice(-60)}:${blur}:${up}`, had = shots.get(key); if (had) return had;
  const i = await load(src), k = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k, [c, g] = paper(W, H), edge = blur * 2;
  g.filter = blur ? `blur(${blur}px)` : 'none'; g.drawImage(i, (W - w) / 2 - edge, (H - h) * up - edge, w + edge * 2, h + edge * 2);
  const [, s] = paper(60, 42); s.drawImage(c, 0, 0, 60, 42); const px = s.getImageData(0, 0, 60, 42).data, cs: number[] = [];
  for (let j = 0; j < px.length; j += 4) cs.push(((255 << 24) | (px[j] << 16) | (px[j + 1] << 8) | px[j + 2]) >>> 0);
  cs.sort((a, b) => light(a) - light(b)); const full = c.toDataURL('image/webp', 0.86), out = { url: full, tones: [0.03, 0.25, 0.5, 0.75, 0.97].map(q => cs[Math.floor(q * (cs.length - 1))]), body: full.split(',')[1] };
  if (shots.size > 12) shots.delete(shots.keys().next().value!); shots.set(key, out); return out;
}
/** A picture from the phone, made small enough to keep, with its colours. */
export async function takePhoto(src: string, credit?: Credit) {
  try {
    const i = await load(src), k = Math.min(1, 1500 / Math.max(i.naturalWidth, i.naturalHeight)), [c, g] = paper(Math.round(i.naturalWidth * k), Math.round(i.naturalHeight * k)); g.drawImage(i, 0, 0, c.width, c.height);
    const q = Math.min(1, 90 / Math.max(c.width, c.height)), [t, s] = paper(Math.max(1, Math.round(c.width * q)), Math.max(1, Math.round(c.height * q))); s.drawImage(c, 0, 0, t.width, t.height);
    const colours = fromPixels(s.getImageData(0, 0, t.width, t.height).data), mean = colours.slice(0, 3).reduce((a, x) => a + lch(x)[0], 0) / Math.max(1, Math.min(3, colours.length)), dark = mean < 0.5;
    mk().step({ photo: { src: c.toDataURL('image/jpeg', 0.88), credit, colours }, art: 'photo', dark, picks: castOf(colours, dark), make: { ...mk().make, body: Math.min(mk().make.body, 0.85) } }); mk().set({ finding: false, view: 'back' });
  } catch (e) { toast((e as Error).message); }
}
events.picture = src => { void takePhoto(src); };
events.photo = r => { void takePhoto(r.src, r.credit); };

const lookOf = (r: Recipe, dark = r.dark): Look => ({ dark, power: r.power });
/** Dims the backdrop as far as the letters and the toolbar need, starting from what was asked for. */
function wear(r: Recipe, dark: boolean, h: Harmony, shot: Shot | null, name = ''): { made: Made; t: Trio; dim: number; art: string } {
  const look = lookOf(r, dark), t = trio(r.picks, h, look, r.seed), a = r.art !== 'none' && r.art !== 'photo' ? draw(r.art, t, dark, r.power, r.turn) : null, tones = r.art === 'photo' ? shot?.tones : a?.tones;
  if (!tones) return { made: build(t, h, look, { ...r.make, body: 1 }, null, 'draft', name), t, dim: 0, art: '' };
  const at = (scrim: number) => { const veil = ((Math.round(scrim * 255) << 24) | (t.back & 0xffffff)) >>> 0, u: Under = { tones: tones.map(x => over(veil, solid(x))), scrim }; return { made: build(t, h, look, r.make, u, 'draft', name), t, dim: scrim, art: a?.svg ?? '', tones: u.tones }; };
  for (let s = r.art === 'photo' ? r.dim : 0; ; s += 0.05) { const x = at(Math.min(s, 0.9)); if (s >= 0.9 || (x.made.keys >= (r.make.strong ? 7 : 4.5) && x.made.special >= 4.5 && x.tones.every(y => ratioTo(x.made.theme.toolbarIcon as number, y) >= 3))) return x; }
}
const ratioTo = (a: number, b: number) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const dressed = (w: ReturnType<typeof wear>, shot: Shot | null, photo: boolean): Theme => { const pic = photo ? shot?.url : w.art ? url(w.art) : undefined; return pic ? { ...w.made.theme, previewImage: pic } as Theme : w.made.theme; };

const MINI = ['qwert', '⇧sdf⌫', '? ⏎'].map(r => [...r].map(c => ({ ...BLANK_KEY, label: c === '?' ? '?1' : c, width: c === ' ' ? 3 : 1, action: { type: c === '⇧' ? 'shift' : c === '⌫' ? 'delete' : c === '⏎' ? 'enter' : c === ' ' ? 'space' : c === '?' ? 'symbols' : 'text' } }) as Key));
export const Mini = ({ t }: { t: Theme }) => <span className="mini" style={boardSkin(t)}>{MINI.map((r, i) => <span key={i}>{r.map((k, j) => <i key={j} style={{ ...skin(k, { ...t, keyCornerRadiusDp: Math.min(5, (t.keyCornerRadiusDp ?? 8) / 2) }, false), flex: k.width }}>{/^[a-z]$/.test(k.label ?? '') ? k.label : ''}</i>)}</span>)}</span>;

export function MakePanel() {
  const m = useMake(), h = HARMONIES.find(x => x.id === m.mix)!, photo = m.art === 'photo' && !!m.photo, [shot, setShot] = useState<Shot | null>(null), busy = ui().tab === 'make';
  useEffect(() => { if (!photo) { setShot(null); return; } let on = true; shoot(m.photo!.src, m.blur, m.up).then(s => on && setShot(s), e => toast((e as Error).message)); return () => { on = false; }; }, [photo, m.photo, m.blur, m.up]);
  const w = useMemo(() => wear(bare(m), m.dark, h, shot), [m, h, shot]), r = bare(m), t = w.t;
  useEffect(() => { ui().set({ draft: dressed(w, shot, photo) }); return () => { ui().set({ draft: null }); }; }, [w, shot, photo, busy]);
  useEffect(() => { const x = setTimeout(save, 900); return () => clearTimeout(x); }, [w]);
  const pick = (role: Role, c: number) => m.set({ picks: { ...m.picks, [role]: solid(c) } }), free = (role: Role) => { const p = { ...m.picks }; delete p[role]; return p; };
  const mine = ROLES.filter(([x]) => m.picks[x] !== undefined), least = Math.min(w.made.keys, w.made.special);
  const shuffle = () => {
    bridge.buzz(); const any = (n: number) => Math.floor(Math.random() * n), all = mine.length === 3;
    if (all) return toast('All three are yours, so there is nothing to shuffle. Let one go first.');
    let mix = m.mix; while (mix === m.mix) mix = HARMONIES[any(HARMONIES.length)].id;
    m.step({ mix, power: any(3), seed: any(360), turn: 1 + any(9999), ...(m.art !== 'none' && m.art !== 'photo' ? { art: ARTS[any(ARTS.length)].id } : {}) });
  };
  const back = () => { bridge.buzz(); const p = m.past.at(-1); if (p) m.set({ ...p, past: m.past.slice(0, -1) }); };
  if (m.finding) return <Find t={t} />;
  return <div className="mk">
    <div className="mk-three">{ROLES.map(([id, n]) => { const own = m.picks[id] !== undefined, c = t[id]; return <div key={id} className={m.view === 'colour' && m.role === id ? 'on' : ''}>
      <button className="mk-c" aria-label={`${n}: ${called(c)}. Change it`} onClick={() => { bridge.buzz(); m.set({ role: id, view: 'colour' }); }}><i style={{ background: css(c) }} /><span><b>{n}</b><small>{called(c)}</small></span></button>
      <button className="mk-l" aria-pressed={own} aria-label={own ? `${n} is yours. Let it change` : `Keep this ${n.toLowerCase()} colour`} onClick={() => { bridge.buzz(); m.step({ picks: own ? free(id) : { ...m.picks, [id]: c } }); }}>{own && <Pic id="_keep" s={16} />}{own ? 'Kept' : 'Free'}</button></div>; })}</div>
    <div className="mk-seg"><Seg label="Part of the theme" value={m.view} onPick={view => m.set({ view })} items={[['blend', 'Mixes'], ['colour', 'Colour'], ['back', 'Backdrop'], ['keys', 'Keys']]} /></div>
    <div className="mk-body">
    {m.view === 'blend' && <>
      <div className="mk-row"><Seg label="Light or dark" value={m.dark ? 'dark' : 'light'} onPick={x => m.step({ dark: x === 'dark' })} items={[['light', 'Light'], ['dark', 'Dark']]} /><Seg label="Strength" value={String(m.power)} onPick={x => m.step({ power: +x })} items={[['0', 'Soft'], ['1', 'Clear'], ['2', 'Strong']]} /></div>
      <div className="mk-grid">{HARMONIES.map(x => { const v = wear(r, m.dark, x, shot); return <button key={x.id} aria-pressed={x.id === m.mix} onClick={() => { bridge.buzz(); m.step({ mix: x.id }); }}><Mini t={dressed(v, shot, photo)} /><b>{x.n}</b></button>; })}</div>
      <p className="hint">{h.about}</p></>}
    {m.view === 'colour' && <>
      <Seg label="Which colour" value={m.role} onPick={role => m.set({ role })} items={ROLES} />
      {!!m.photo && <div><small className="mk-h">From your picture</small><div className="sw">{m.photo.colours.map(c => <button key={c} aria-label={`${called(c)}, ${hex(c)}`} aria-pressed={solid(c) === (m.picks[m.role] ?? t[m.role])} style={{ background: css(c) }} onClick={() => { bridge.buzz(); m.step({ picks: { ...m.picks, [m.role]: solid(c) } }); }} />)}</div></div>}
      <Picker value={m.picks[m.role] ?? t[m.role]} onChange={c => pick(m.role, c)} plain />
      {m.picks[m.role] !== undefined && (!suits(m.role, m.picks[m.role]!, m.dark) ? <p className="note"><Icon id="check" />A {m.dark ? 'darker' : 'lighter'} shade of your {called(m.picks[m.role]!).toLowerCase()} is used, to suit a {m.dark ? 'dark' : 'light'} keyboard.</p> : paler(m.role, m.picks[m.role]!, lookOf(m)) && <p className="note"><Icon id="check" />A quieter shade of your {called(m.picks[m.role]!).toLowerCase()} is used behind the keys. <button className="link" onClick={() => m.step({ power: 2 })}>Use it full strength</button></p>)}</>}
    {m.view === 'back' && <>
      <div className="mk-arts">{[{ id: 'none', n: 'Plain' }, ...ARTS].map(a => <button key={a.id} aria-pressed={m.art === a.id} onClick={() => { bridge.buzz(); m.step({ art: a.id, ...(a.id !== 'none' && m.make.body === 1 ? { make: { ...m.make, body: 0.88 } } : {}) }); }}><i style={{ background: a.id === 'none' ? css(t.back) : `url("${url(draw(a.id, t, m.dark, m.power, m.turn).svg)}") center/cover` }} />{a.n}</button>)}
        <button aria-pressed={photo} onClick={() => { bridge.buzz(); if (m.photo) m.step({ art: 'photo' }); else bridge.picture(); }}><i style={m.photo ? { background: `url("${m.photo.src}") center/cover` } : { display: 'grid', placeItems: 'center' }}>{!m.photo && <Pic id="gallery" s={24} />}</i>Picture</button></div>
      {photo ? <>
        <div className="mk-row"><Btn small icon="open" onClick={() => bridge.picture()}>Another picture</Btn><Btn small icon="search" onClick={() => m.set({ finding: true })}>Find a photo</Btn><Btn small onClick={() => m.step({ picks: castOf(m.photo!.colours, m.dark) })}>Use its colours</Btn></div>
        {m.photo!.credit && <p className="hint">Photo by {m.photo!.credit.photographer} on {SOURCES[m.photo!.credit.provider] ?? m.photo!.credit.provider}</p>}
        <Slider name="Blur" min={0} max={30} step={2} value={m.blur} fmt={v => (v ? `${v}` : 'Sharp')} onChange={blur => m.set({ blur })} />
        <Slider name="Dim" min={0} max={0.9} step={0.05} value={m.dim} fmt={v => `${Math.round(v * 100)}%`} onChange={dim => m.set({ dim })} />
        <Slider name="Up or down" min={0} max={1} step={0.05} value={m.up} fmt={v => (v < 0.35 ? 'Top' : v > 0.65 ? 'Bottom' : 'Middle')} onChange={up => m.set({ up })} />
        {w.dim > m.dim + 0.01 && <p className="note"><Icon id="check" />Dimmed to {Math.round(w.dim * 100)}%, so the letters stay clear.</p>}</>
        : <div className="mk-row">{m.art !== 'none' && <Btn small icon="redo" onClick={() => { bridge.buzz(); m.step({ turn: m.turn + 1 }); }}>Draw it again</Btn>}<Btn small icon="open" onClick={() => bridge.picture()}>Use a picture</Btn><Btn small icon="search" onClick={() => m.set({ finding: true })}>Find a photo</Btn></div>}</>}
    {m.view === 'keys' && <>
      <div className="chips four">{SHAPES.map(([id, n]) => <button key={id} className="chip" aria-pressed={m.make.shape === id} onClick={() => { bridge.buzz(); m.step({ make: { ...m.make, shape: id } }); }}><i className="shape" style={{ ...skin({ ...BLANK_KEY, label: 'a' } as Key, { ...w.made.theme, keyShape: id }, false) }}>a</i>{n}</button>)}</div>
      <Slider name="Rounded corners" min={0} max={28} step={1} unit="dp" value={m.make.radius} onChange={radius => m.set({ make: { ...m.make, radius } })} />
      {m.art !== 'none' && <Slider name="Solid keys" min={0.3} max={1} step={0.05} value={m.make.body} fmt={v => `${Math.round(v * 100)}%`} onChange={body => m.set({ make: { ...m.make, body } })} />}
      <div className="mk-row"><b>Key edges</b><Seg label="Key edges" value={m.make.edge} onPick={edge => m.step({ make: { ...m.make, edge } })} items={[['auto', 'Auto'], ['none', 'None'], ['fine', 'Fine'], ['clear', 'Clear']]} /></div>
      <div className="mk-row"><b>Letters</b><Seg label="Letters" value={m.make.strong ? 'strong' : 'clear'} onPick={x => m.step({ make: { ...m.make, strong: x === 'strong' } })} items={[['clear', 'Clear'], ['strong', 'Strongest']]} /></div></>}
    </div>
    {m.keeping && <Keep w={w} h={h} shot={shot} />}
    {!m.keeping && <div className="mk-bar"><span className={least < 4.5 ? 'low' : ''}><b>{least >= 7 ? 'Very easy to read' : least >= 4.5 ? 'Easy to read' : 'Faint'}</b><small>Letters {least.toFixed(1)} to 1, Enter {w.made.enter.toFixed(1)} to 1</small></span>
      <button className="sq" aria-label="Go back one" disabled={!m.past.length} onClick={back}><Icon id="undo" /></button><Btn icon="redo" onClick={shuffle}>Shuffle</Btn><Btn main icon="check" onClick={() => m.set({ keeping: true })}>Keep</Btn></div>}
  </div>;
}

const Tick = ({ on, set, children }: { on: boolean; set(v: boolean): void; children: React.ReactNode }) => <button className="mk-tick" role="checkbox" aria-checked={on} onClick={() => { bridge.buzz(); set(!on); }}><i>{on && <Icon id="check" s={16} />}</i>{children}</button>;
/** The last step: a name, the matching light or dark one, and whether the two take turns. */
function Keep({ w, h, shot }: { w: ReturnType<typeof wear>; h: Harmony; shot: Shot | null }) {
  const m = useMake(), d = useStore(s => s.doc!), [name, setName] = useState(title(w.t)), [both, setBoth] = useState(true), [turns, setTurns] = useState(false), can = !!d.extra.themesKnown || !d.extra.settingsKnown, twin = useMemo(() => wear(bare(m), !m.dark, h, shot), [m, h, shot]);
  const photo = m.art === 'photo' && !!m.photo, flat = async (x: ReturnType<typeof wear>) => (photo ? shot?.body : x.art ? (await shoot(url(x.art), 0, 0.5)).body : undefined);
  const keep = async () => {
    bridge.buzz(); const now = Date.now(), n = name.trim() || title(w.t), list = both ? [w, twin] : [w], word = (dark: boolean) => (both ? `${n} ${dark ? 'dark' : 'light'}` : n), made: Theme[] = [];
    for (const [i, x] of list.entries()) { const pic = await flat(x); made.push({ ...x.made.theme, id: `custom_${now + i}`, name: word(i ? !m.dark : m.dark), ...(pic ? { backgroundImageBase64: pic } : {}), ...(photo && m.photo!.credit ? { backgroundPhoto: m.photo!.credit } : {}) } as Theme); }
    const [day, night] = m.dark ? [made[1], made[0]] : [made[0], made[1]];
    st().edit(q => { q.themes.push(...made); q.settings.keyboard_theme_id = { type: 'string', value: made[0].id }; if (both && turns) { q.settings.auto_theme_enabled = { type: 'boolean', value: true }; q.settings.auto_theme_light_id = { type: 'string', value: day.id }; q.settings.auto_theme_dark_id = { type: 'string', value: night.id }; } });
    st().set({ themeId: made[0].id }); m.set({ keeping: false }); save(); show('theme'); toast(both ? `${n} is on, with its ${m.dark ? 'light' : 'dark'} twin beside it.` : `${n} is on.`);
  };
  return <div className="mk-keep"><div className="mk-pair"><figure><Mini t={dressed(w, shot, photo)} />{m.dark ? 'Dark' : 'Light'}</figure>{both && <figure><Mini t={dressed(twin, shot, photo)} />{m.dark ? 'Light' : 'Dark'}</figure>}
    <div><label className="field">Name<input value={name} onChange={e => setName(e.target.value)} maxLength={40} /></label></div></div>
    <Tick on={both} set={setBoth}>Make the matching {m.dark ? 'light' : 'dark'} one too</Tick>
    {both && can && <Tick on={turns} set={setTurns}>Light by day, dark by night</Tick>}
    <div className="mk-row"><Btn onClick={() => m.set({ keeping: false })}>Not yet</Btn><Btn main icon="check" onClick={() => void keep()}>Keep and use</Btn></div></div>;
}

// ---- finding a photo. Unsplash's own colour words, the nearest one to the backdrop chosen to start with.
const WORDS: [string, number | null, string][] = [['Any colour', null, ''], ['White', -1, 'white'], ['Black', -2, 'black'], ['Red', 25, 'red'], ['Orange', 58, 'orange'], ['Yellow', 98, 'yellow'], ['Green', 145, 'green'], ['Teal', 190, 'teal'], ['Blue', 258, 'blue'], ['Purple', 305, 'purple'], ['Magenta', 345, 'magenta']];
export const wordFor = (c: number) => { const [l, k, h] = lch(c); if (k < 0.02) return l > 0.6 ? 'white' : 'black'; return WORDS.filter(x => (x[1] ?? -1) >= 0).sort((a, b) => Math.abs(((a[1]! - h + 540) % 360) - 180) - Math.abs(((b[1]! - h + 540) % 360) - 180))[0][2]; };
const IDEAS = ['minimal', 'paper', 'sky', 'dunes', 'leaves', 'water', 'gradient', 'geometric'];
type Hits = { items: NonNullable<Found['items']>; page: number; more: boolean; why: string; own: boolean; busy: boolean };
const NONE: Hits = { items: [], page: 0, more: false, why: '', own: true, busy: true };
function Find({ t }: { t: Trio }) {
  const m = useMake(), can = bridge.canFind(), [q, setQ] = useState('minimal'), [col, setCol] = useState(wordFor(t.back)), [hits, setHits] = useState(NONE), [coming, setComing] = useState('');
  useEffect(() => {
    if (!can) return;
    events.photos = r => setHits(h => ({ items: r.page > 1 ? [...h.items, ...(r.items ?? []).filter(x => !h.items.some(y => y.id === x.id))] : r.items ?? [], page: r.page, more: !!r.more, why: r.why ?? '', own: r.own ?? true, busy: false }));
    return () => { events.photos = undefined; };
  }, [can]);
  useEffect(() => { if (!can) return; const x = setTimeout(() => { setHits(NONE); bridge.find(q, col, 1); }, 450); return () => clearTimeout(x); }, [can, q, col]);   // a search is one of fifty an hour, so wait until the typing stops
  const more = () => { bridge.buzz(); setHits(h => ({ ...h, busy: true, why: '' })); bridge.find(q, col, hits.page + 1); }, take = (id: string) => { bridge.buzz(); setComing(id); bridge.photo(id); setTimeout(() => setComing(c => (c === id ? '' : c)), 12000); };
  return <div className="mk finder"><div className="mk-row"><button className="sq" aria-label="Back to the theme" onClick={() => m.set({ finding: false })}><Icon id="left" /></button><input aria-label="What to look for" value={q} onChange={e => setQ(e.target.value)} /></div>
    <div className="mk-ideas">{IDEAS.map(x => <button key={x} aria-pressed={x === q} onClick={() => setQ(x)}>{x}</button>)}</div>
    <div className="mk-ideas cols">{WORDS.map(([n, , id]) => <button key={n} aria-pressed={id === col} onClick={() => setCol(id)}>{id && <i style={{ background: id === 'white' ? '#fff' : id }} />}{n}</button>)}</div>
    <div className="mk-body">{!can ? <Drawn t={t} q={q} col={col} /> : <>
      {hits.why === 'key' ? <div className="mk-key"><p>Unsplash gives each person a free key of their own. Put yours in under Photos, and searches start working here.</p><Btn small main onClick={() => { bridge.buzz(); const why = bridge.link('photos'); if (why) toast(why); }}>Open Photos</Btn></div>
        : hits.why ? <div className="mk-key"><p>{hits.why}</p><Btn small onClick={() => { setHits(NONE); bridge.find(q, col, 1); }}>Try again</Btn></div>
        : !hits.own && hits.items.length > 0 && <div className="mk-key"><p>These come from the photo services already set up. With your own Unsplash key, its photos show here too.</p><Btn small onClick={() => { bridge.buzz(); const why = bridge.link('photos'); if (why) toast(why); }}>Open Photos</Btn></div>}
      <div className="mk-shots">{hits.items.map(x => <button key={x.id} disabled={!!coming} aria-label={`${x.alt || 'Photo'}, by ${x.by}`} onClick={() => take(x.id)}><i style={{ background: `${x.colour || '#ddd'} url("${x.thumb.replace(/["\\\n]/g, '')}") center/cover` }}>{coming === x.id && <b>Coming</b>}</i><small>{x.by}</small></button>)}
        {hits.busy && !hits.items.length && Array.from({ length: 6 }, (_, i) => <span key={i} className="mk-wait"><i /><small /></span>)}</div>
      {!hits.busy && !hits.why && !hits.items.length && <p className="hint">No photos for that. Try another word, or any colour.</p>}
      {hits.more && <Btn small disabled={hits.busy} onClick={more}>{hits.busy ? 'Looking' : 'More photos'}</Btn>}</>}
      <p className="hint">A picture saved from Backdrops or anywhere else opens with Use a picture.</p></div></div>;
}
/** Stand-ins where the page is by itself. Inside Studio Keyboard the keyboard does the searching. */
function Drawn({ t, q, col }: { t: Trio; q: string; col: string }) {
  const hue = WORDS.find(x => x[2] === col)?.[1] ?? null, base = hue === null ? t : trio({}, HARMONIES[1], { dark: hue === -2, power: hue < 0 ? 0 : 2 }, hue < 0 ? 200 : hue), list = ['hills', 'sun', 'waves', 'leaves', 'arches', 'slopes'].map((a, i) => ({ a, svg: draw(a, base, hue === -2, 2, i + q.length * 7).svg }));
  return <><p className="note"><Icon id="search" />Drawings stand in for photos here. In Studio Keyboard these come from Unsplash, through the free access key you put in the keyboard’s own settings, and each keeps its photographer’s name.</p>
    <div className="mk-shots">{list.map(x => <button key={x.a} onClick={() => { bridge.buzz(); void takePhoto(url(x.svg)); }}><i style={{ background: `url("${url(x.svg)}") center/cover` }} /><small>Photographer’s name</small></button>)}</div></>;
}
