// Show me how: the real buttons, one at a time, with a ring round the one to press. Each step moves on by itself once it is done.
import { useEffect, useReducer, useRef, useState } from 'react';
import { create } from 'zustand';
import { bridge } from './bridge';
import { Btn } from './bits';
import { hex } from './core/colour';
import { layerNames, ROW, view } from './core/doc';
import type { Key } from './core/types';
import { fi, few, go, P } from './find';
import { already, actOfId, findKey, keyAt, must, nowLayer, run, tell, type KeySpec, type Move } from './plan';
import { say as sayValue } from './settings';
import { layoutNow, st, themeNow, toast, ui, type Tab } from './state';
import { PARTS as COLOURS } from './theme';

type Find = string | (() => Element | null | undefined);
/** say: what to do. find: the thing to press. done: true once it has happened. ready: gets the screen to where it can be pressed. act: does it for you; without one, it presses the thing. */
type Step = { say: string; more?: string; find?: Find; done(): boolean; ready?(): void; act?(): void };
type Tour = { steps: Step[]; n: number; set(p: Partial<Tour>): void };
export const useTour = create<Tour>(set => ({ steps: [], n: 0, set }));
export const stop = () => { fi().set({ reveal: '' }); useTour.getState().set({ steps: [], n: 0 }); };

const $ = (f?: Find) => (typeof f === 'string' ? document.querySelector(f) : f?.()) ?? null;
const text = (box: string, t: string) => () => [...document.querySelectorAll(`${box} button`)].find(b => b.textContent?.trim().replace(/\d+$/, '').trim() === t);
const type = (id: string, v: string) => () => { const i = document.querySelector<HTMLInputElement>(id); if (!i) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); };

// ---- the way to each place
const NAME: Record<Tab, string> = { home: 'Home', look: 'Looks', size: 'Size', keys: 'Keys', settings: 'Settings', theme: 'Colours and theme' }, DOOR: Partial<Record<Tab, string>> = { look: 'How it looks', size: 'Size and spacing', keys: 'Keys', settings: 'What it does' };
const tab = (t: Tab): Step[] => t === 'theme' ? [...tab('look').map(s => ({ ...s, done: () => ['look', 'theme'].includes(ui().tab) })), { say: 'Tap Colours and theme', find: '.looks .wide', done: () => ui().tab === 'theme' }]
  : [{ say: `Tap ${NAME[t]}`, find: () => (ui().tab === 'home' ? [...document.querySelectorAll('.doors button')].find(b => b.querySelector('b')?.textContent === DOOR[t]) : text('nav', NAME[t])()), done: () => ui().tab === t }];
const layer = (id = 'letters'): Step[] => { const n = layerNames(layoutNow(st().doc!, st().layoutId)).find(l => l[0] === id)?.[1] ?? id; return [{ say: `Tap ${n}`, more: 'That is the set of keys to change.', find: text('.panel .seg', n), ready: () => st().set({ sel: [] }), done: () => st().layer === id }]; };
const SCENE: Record<string, string> = { keys: 'Keyboard', panels: 'Panels', tools: 'Tools', back: 'Behind' };
function setting(k: string): Step[] {
  const r = ROW.get(k)!, p = r.h, there = () => ui().tab === 'settings' && fi().part === p && fi().q === null && !fi().chg, calm = () => { if (fi().focus || fi().open) fi().set({ focus: '', open: '' }); };
  const onKeys = P[p].s === 'keys';
  return [...tab('settings'),
    ...(onKeys ? [] : [{ say: `Tap ${SCENE[P[p].s]}`, find: text('.scenes', SCENE[P[p].s]), ready: calm, done: () => fi().scene === P[p].s }]),
    { say: `Tap ${P[p].n}`, more: onKeys ? 'It’s on the keyboard below.' : undefined, find: () => document.querySelector(`.dock [data-part="${p}"]`), ready: () => { if (onKeys && fi().scene !== 'keys') fi().set({ scene: 'keys' }); calm(); }, act: () => { go(p); }, done: there },
    { say: 'Tap Everything here', more: 'This one is further in.', find: text('.ways', 'Everything here'), act: () => fi().set({ view: 'all' }), done: () => fi().view === 'all' || !!document.querySelector(`.s[data-k="${r.k}"]`) || few(st().doc!, p).includes(r) }];
}
const key = (name: string): Step => { let a = ''; return { say: `Tap the ${name.trim() || 'blank'} key`, find: () => { a = findKey(nowLayer(), name) ?? a; return document.querySelector(`.board [data-a="${a}"]`); }, ready: () => { if (ui().multi) ui().set({ multi: false }); }, act: () => st().set({ sel: [must(nowLayer(), name)] }), done: () => st().sel.length === 1 && st().sel[0] === findKey(nowLayer(), name) }; };
const picked = (): ReturnType<typeof keyAt> => { const a = st().sel[0]; return a ? keyAt(nowLayer(), a) : undefined; };
const page = (n: string): Step => ({ say: `Tap ${n}`, find: text('.keyhead .seg', n), done: () => text('.keyhead .seg', n)()?.getAttribute('aria-pressed') === 'true' });

function wear(s: KeySpec, on?: Key): Step[] {
  const out: Step[] = [], old = on?.longPress ?? [], more = s.hold?.filter(c => !old.includes(c)) ?? [];
  if (s.does) { const a = actOfId(s.does)!, is = () => JSON.stringify(picked()?.action) === JSON.stringify(a.action);
    out.push(page('Does'), { say: 'Tap Choose from all actions', find: () => [...document.querySelectorAll('.panel .btn')].find(b => b.textContent?.includes('Choose from all')), done: () => ui().sheet === 'actions' || is() },
      { say: `Find ${a.name} and tap it`, find: () => [...document.querySelectorAll('.act')].find(b => b.querySelector('b')?.firstChild?.textContent === a.name), done: () => is() || document.querySelector('.act-now h2')?.textContent === a.name }, { say: 'Tap Use on this key', find: () => [...document.querySelectorAll('.act-now .btn')][0], done: is }); }
  if (s.shows != null) out.push(page('Key'), { say: s.shows ? `Type ${s.shows} here` : 'Clear this box', find: '#key-label', act: type('#key-label', s.shows), done: () => (picked()?.label ?? '') === s.shows });
  if (s.types && s.types !== s.shows) out.push(page('Key'), { say: `Type ${s.types} here`, more: 'This is what the key types.', find: '#key-output', act: type('#key-output', s.types), done: () => picked()?.output === s.types });
  if (s.width != null) { const w = s.width; out.push(page('Key'), { say: `Set the width to ${w}`, more: 'Plus is wider, minus is narrower. You can also pull the lime handle on the key.', find: () => document.querySelector(`.panel [aria-label="${(picked()?.width ?? 1) < w ? 'Wider' : 'Narrower'}"]`), act: () => { run([{ do: 'key', key: place(), set: { width: w } }]); }, done: () => Math.abs((picked()?.width ?? 1) - w) < 0.01 }); }
  // Add puts new ones at the end. Any other order, or taking some away, is done for you.
  if (s.hold) { const all = () => JSON.stringify(picked()?.longPress) === JSON.stringify(s.hold), adds = more.length > 0 && JSON.stringify([...old, ...more]) === JSON.stringify(s.hold), box = () => document.querySelector<HTMLInputElement>('#hold-add');
    out.push(page('Hold'), ...(adds ? [{ say: `Type ${more.join(' ')} here`, find: '#hold-add', act: () => type('#hold-add', more.join(' '))(), done: () => all() || box()?.value.trim() === more.join(' ') }, { say: 'Tap Add', find: () => box()?.parentElement?.querySelector('button'), done: all }] : [{ say: `Set the hold characters to ${s.hold.join(' ') || 'none'}`, more: 'Tap one to move or remove it. The button below does it for you.', act: () => { run([{ do: 'key', key: place(), set: { hold: s.hold } }]); }, done: all }])); }
  for (const [d, v] of Object.entries(s.swipe ?? {})) out.push(page('Swipe'), { say: v ? `Type ${v} here` : 'Clear this box', find: `#flick-${d}`, act: type(`#flick-${d}`, v), done: () => (picked()?.flick?.[d] ?? '') === v });
  return out;
}
const place = () => { const [r, i] = st().sel[0].split(':').map(Number); return `r${r + 1}k${i + 1}`; };
const letGo = (): Step => ({ say: 'Tap the same key again to let go of it', find: () => document.querySelector('.board .key.sel'), act: () => st().set({ sel: [] }), done: () => !st().sel.length });
const whole = (m: Move): Step => { let ok = false; return { say: tell(m), more: 'This one takes a few drags by hand. The button below does it for you.', done: () => ok, act: () => { const why = run([m]); if (why) toast(why); ok = true; } }; };

function teach(m: Move): Step[] {
  switch (m.do) {
    case 'set': { const r = ROW.get(m.key)!;
      return [...setting(m.key), { say: tell(m), more: r.u === 'n' ? 'Slide it, or let me set it exactly.' : undefined, find: () => { const s = document.querySelector(`.s[data-k="${r.k}"]`); return r.u === 'b' ? [...(s?.querySelectorAll('.onoff button') ?? [])][m.value ? 0 : 1] : r.u === 'c' ? [...(s?.querySelectorAll('.opts button') ?? [])].find(b => b.textContent === sayValue(r, m.value)) : s; }, ready: () => { if (fi().reveal !== r.k) fi().set({ reveal: r.k }); }, act: () => { run([m]); }, done: () => already(m) }]; }
    case 'open': { let ok = false; const r = ROW.get(m.key)!; return [...setting(m.key), { say: `Tap Open beside ${r.n}`, more: 'This one is set in WM Keyboard itself.', find: () => document.querySelector(`.s[data-k="${r.k}"] .op`) ?? document.querySelector(`.s[data-k="${r.k}"]`), ready: () => { if (fi().reveal !== r.k) fi().set({ reveal: r.k }); const b = document.querySelector<HTMLElement>(`.s[data-k="${r.k}"] .op`); if (b && !b.dataset.t) { b.dataset.t = '1'; b.addEventListener('click', () => { ok = true; }, { once: true }); } }, done: () => ok }]; }
    case 'row': { const n = view(st().doc!, layoutNow(st().doc!, st().layoutId), m.layer ?? st().layer).layer.rows.length; if (m.at && m.at <= n || m.layer && m.layer !== 'letters' && m.layer !== 'symbols' && m.layer !== 'symbols2') return [...tab('keys'), ...layer(m.layer ?? st().layer), whole(m)];
      const ks = m.keys ?? []; let had = -1; const rows = () => nowLayer().rows, last = () => rows()[rows().length - 1];
      return [...tab('keys'), ...layer(m.layer ?? st().layer), { say: 'Tap New row', more: 'It goes at the bottom, with one blank key in it.', find: text('.panel .row', 'New row'), ready: () => { if (had < 0) { had = rows().length; if (st().sel.length) st().set({ sel: [] }); } }, done: () => had >= 0 && rows().length > had },
        ...ks.flatMap((k, i): Step[] => [...(i ? [letGo(), { say: 'Tap Letter', more: `That adds key ${i + 1} of ${ks.length} to the end of the row.`, find: text('.chips', 'aLetter'), act: () => { run([{ do: 'add', row: rows().length, key: { shows: 'a' } }]); }, done: () => last().length > i }] : []), ...wear(k)]),
        ...(ks.length ? [] : [{ say: 'Type what this key shows', more: 'Then tap it again to let go, and use the keys on offer to add more.', find: '#key-label', act: () => undefined, done: () => !!picked()?.label }])]; }
    case 'add': return [...tab('keys'), ...layer(m.layer ?? st().layer), ...(() => { let had = -1; const n = () => nowLayer().rows.flat().length + (nowLayer().numberRow?.length ?? 0), r = m.row; return [{ say: `Hold Letter and drag it to ${r ? `row ${r}` : 'the number row'}`, more: m.index ? `Drop it as key ${m.index} from the left. A lime line shows where it lands.` : 'Drop it at the end. A lime line shows where it lands.', find: text('.chips', 'aLetter'), ready: () => { if (had < 0) { had = n(); st().set({ sel: [] }); } }, act: () => { run([{ ...m, key: { shows: 'a' } }]); }, done: () => had >= 0 && n() > had } as Step]; })(), ...wear(m.key)];
    case 'key': return [...tab('keys'), ...layer(m.layer ?? st().layer), key(m.key), ...wear(m.set, keyAt(nowLayer(m.layer), findKey(nowLayer(m.layer), m.key) ?? '9:9'))];
    case 'delete': return [...tab('keys'), ...layer(m.layer ?? st().layer), ...m.keys.flatMap((k): Step[] => { let gone = false; return [{ ...key(k), done: () => gone || key(k).done() }, { say: 'Tap Delete', find: () => [...document.querySelectorAll('.keyhead .danger')][0], done: () => { if (!st().sel.length) gone = true; return gone; } }]; })];
    case 'move': return [...tab('keys'), ...layer(m.layer ?? st().layer), whole(m)];
    case 'theme': return [...tab('theme'), { say: 'Tap Themes', find: text('.panel .seg', 'Themes'), done: () => !!document.querySelector('.themes') }, { say: tell(m), find: () => [...document.querySelectorAll('.theme')].find(b => b.lastChild?.textContent === themeNow(st().doc!, m.id).name), done: () => already(m) }];
    case 'colour': { const p = COLOURS.find(x => x.id === m.part)!, f = p.f.find(x => x[1] === m.which)!; return [...tab('theme'), { say: 'Tap Colours', find: text('.panel .seg', 'Colours'), done: () => !!document.querySelector('.parts') }, { say: `Tap ${p.name}`, find: text('.parts', p.name), done: () => ui().part === p.id },
      ...(p.f.length > 1 ? [{ say: `Tap ${m.which}`, find: () => [...document.querySelectorAll(`.seg[aria-label="${p.name}"] button`)].find(b => b.textContent === m.which), done: () => [...document.querySelectorAll(`.seg[aria-label="${p.name}"] button`)].find(b => b.textContent === m.which)?.getAttribute('aria-pressed') === 'true' }] : []), { say: `Pick your colour, or type ${m.colour}`, find: '#hex', act: () => { run([m]); }, done: () => hex(themeNow(st().doc!, st().themeId)[f[0]] ?? 0) === m.colour }]; }
    case 'shape': return [...tab('theme'), { say: 'Tap Shape', find: text('.panel .seg', 'Shape'), done: () => !!document.querySelector('.panel .shape') }, whole(m)].map(s => (s.more ? { ...s, more: 'Tap a shape, or use the sliders. The button below does it for you.' } : s));
    case 'layout': return [whole(m)];
  }
}
export function start(moves: Move[]) { const left = moves.filter(m => !already(m)); if (!left.length) return toast('It’s already like that.'); const steps = left.flatMap(teach); ui().set({ sheet: '', fitting: false }); useTour.getState().set({ steps, n: 0 }); }

export function Guide() {
  const { steps, n, set } = useTour(), step = steps[n], [box, setBox] = useState<DOMRect | null>(null), [, tick] = useReducer(x => x + 1, 0), seen = useRef(-1);
  useEffect(() => {
    if (!step) return;
    let at = n, quiet = 0; seen.current = -1;
    const look = () => {
      // Steps already done are passed over, one after another.
      while (at < steps.length && (steps[at].ready?.(), steps[at].done())) at++;
      if (at !== n) { if (++quiet < 2) return; bridge.buzz(); if (at >= steps.length) { stop(); toast('That’s it. Undo takes it back, and Send puts it on your keyboard.'); } else set({ n: at }); return; }
      const e = $(step.find); if (e && seen.current !== n) { seen.current = n; if (!e.closest('.dock')) e.scrollIntoView({ block: 'center' }); }
      const r = e?.getBoundingClientRect(); setBox(o => (r && o && r.x === o.x && r.y === o.y && r.width === o.width && r.height === o.height ? o : r ?? null)); tick();
    };
    look(); const t = window.setInterval(look, 120); return () => clearInterval(t);
  }, [steps, n]);
  if (!step) return null;
  const app = document.querySelector('.app')!.getBoundingClientRect(), low = !box || box.y + box.height / 2 < app.top + app.height * 0.5, main = document.querySelector('main')!.getBoundingClientRect(), left = steps.length - n;
  const act = () => { bridge.buzz(); if (step.act) step.act(); else ($(step.find) as HTMLElement | null)?.click(); };
  return <>{box && <div className="tour-ring" style={{ left: box.x - 9, top: box.y - 9, width: box.width + 18, height: box.height + 18 }} />}
    <section className="tour" role="dialog" aria-label="Show me how" style={low ? { bottom: Math.max(12, app.bottom - Math.max(main.bottom + 50, (box?.bottom ?? 0) + 16) - 190) } : { top: `calc(var(--top) + 10px)` }}>
      <div aria-live="polite"><b>{step.say}</b>{step.more && <p>{step.more}</p>}</div>
      <div className="row"><Btn small main={!step.find} icon="check" onClick={act}>Do this step</Btn><Btn small icon="close" onClick={stop}>Stop</Btn><small>{left === 1 ? 'Last step' : `${left} steps to go`}</small></div>
    </section></>;
}
