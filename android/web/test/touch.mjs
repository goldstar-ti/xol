// Settings by touch, with real touches. Each lands on the part and the moment, and what is sent carries the type and value WM Keyboard stores.
import { app, DATA, MINI, ok, to } from './lib.mjs'; import fs from 'fs';
const { b, x, p, errs, open, box, send } = await app();
await open('mini.wmconfig.json', MINI); await to(p, 'Settings');
const c = await x.newCDPSession(p), touch = (type, q, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: q, y }] });
const move = async (sel, dx, dy, hold = 0, steps = 8) => { const a = await box(sel); await touch('touchStart', a.cx, a.cy); if (hold) await p.waitForTimeout(hold); for (let i = 1; (dx || dy) && i <= steps; i++) await touch('touchMove', a.cx + dx * i / steps, a.cy + dy * i / steps); await touch('touchEnd'); await p.waitForTimeout(30); };
const now = async () => `${await p.locator('.part b').innerText()}/${await p.locator('.part small').innerText()}`.replace(/\n.*(?=\/)/s, '');
const is = async (name, want) => { const got = await now(); ok(`${name}: ${got}`, got === want); };
await move('[data-part=del]', 0, 0); await is('tap delete', 'Delete/What it does'); await move('[data-part=del]', 0, 0, 620); await is('hold delete', 'Delete/Hold'); await move('[data-part=del]', -90, 0); await is('swipe delete', 'Delete/Swipe');
await move('[data-part=space]', 0, 0); await is('tap space', 'Spacebar/What it does'); await move('[data-part=letters]', 0, 0, 620); await is('hold a letter', 'Hold popup/Hold'); await move('[data-part=letters]', 0, 34); await is('flick a letter', 'Flicks and swipes/Swipe'); await move('[data-part=letters]', 180, 20); await is('glide over letters', 'Gliding to type/Swipe'); await move('[data-part=strip]', 0, 0); await is('tap the suggestions', 'Suggestions/What it does');
await p.click('[aria-label="Size of this app"]'); await p.click('.fitbar >> text=Normal'); await p.waitForTimeout(150);
ok('at the normal size a part opens on four settings', await p.locator('.s').count() === 4 && await p.locator('.s .help').count() === 4); await p.click('.fitbar >> text=Dense'); await p.click('.fitbar [aria-label=Done]'); await p.waitForTimeout(150);
// every part opens, with all its folds open, and holds as many rows as it says
let seen = new Set(), short = [], want = JSON.parse(fs.readFileSync(DATA + 'settings.json')), by = {}; want.forEach(r => [...new Set([r.h, ...(r.a ?? [])])].forEach(q => (by[q] ??= []).push(r.k)));
const list = async id => { const more = p.locator('.ways >> text=Everything here'); if (await more.count()) await more.evaluate(e => e.click()); for (let i = 0; i < 3; i++) await p.locator('.fold[aria-expanded=false]').evaluateAll(e => e.forEach(f => f.click())); const ks = await p.locator('.s').evaluateAll(e => e.map(q => q.dataset.k)), miss = by[id].filter(k => !ks.includes(k)); ks.forEach(k => seen.add(k)); if (miss.length) short.push([id, miss]); };
for (const id of ['text', 'strip', 'chips', 'toolbox', 'bar', 'clips', 'voice', 'nums', 'letters', 'shift', 'del', 'sym', 'comma', 'globe', 'space', 'enter', 'emojikey', 'size', 'looks', 'feel', 'rows']) { await p.locator(`.map [data-part=${id}]`).first().focus(); await p.keyboard.press('Enter'); await list(id); }
for (const [from, name, id] of [['letters', 'Key bubble', 'bubble'], ['letters', 'Hold popup', 'popup'], ['letters', 'Gliding to type', 'glide'], ['letters', 'Flicks and swipes', 'flick'], ['letters', 'Words on the keys', 'octo'], ['globe', 'Languages', 'lang']]) { await p.locator(`.map [data-part=${from}]`).first().focus(); await p.keyboard.press('Enter'); await p.locator('.near .tag', { hasText: name }).evaluate(e => e.click()); await list(id); }
for (const s of ['Panels', 'Tools', 'Behind']) { await p.click(`.scenes >> text=${s}`); for (const id of await p.locator('.ptiles button').evaluateAll(e => e.map(q => q.dataset.part))) { await p.locator(`.ptiles [data-part=${id}]`).evaluate(e => e.click()); await list(id); } }
ok(`every part lists all its settings, and together they reach all ${want.length} rows (${seen.size})`, !short.length && seen.size === want.length); if (short.length) console.log(JSON.stringify(short).slice(0, 600));
// one of each control
const q = async t => { if (!await p.locator('#find').count()) await p.click('[aria-label="Find by word"]'); await p.fill('#find', t); await p.waitForTimeout(40); };
await q('swipe distance for a word'); const sl = await box('.thin'); await touch('touchStart', sl.x + 20, sl.cy); for (let i = 1; i < 8; i++) await touch('touchMove', sl.x + 20 + i * 8, sl.cy); await touch('touchEnd');
await q('what the microphone opens'); await p.click('.opts >> text=Compact bar'); await q('one swipe step deletes'); await p.click('.opts >> text=Characters');
await p.click('.scenes >> text=Keyboard'); ok('changed settings are marked on the keyboard', await p.locator('.menu .dot').count() >= 2); await to(p, 'Home'); await p.click('.seen'); ok('and listed together', await p.locator('.s').count() === 3);
await p.click('[aria-label^="Put back: One swipe"]'); ok('one can be put back', await p.locator('.s').count() === 2);
await q('everything on a hold'); ok('a search lights the keys', +(await p.locator('[data-part=space] em').innerText()) > 3);
await q('emoji font'); await p.locator('.op').first().click(); ok(`Open goes to the exact row (${await p.evaluate(() => window.__link)})`, /^[\w/]+\?setting=\w+$/.test(await p.evaluate(() => window.__link)));
const out = (await send('touch')).map(f => JSON.parse(f[1])).map(f => f.settings ?? f.sections.settings)[0];
ok(`sent as WM Keyboard stores them ${JSON.stringify(out)}`, out.voice_ui_mode?.type === 'string' && out.voice_ui_mode.value === 'strip' && out.backspace_word_step_dp?.type === 'int' && Number.isInteger(out.backspace_word_step_dp.value) && Object.keys(out).length === 2);
ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await b.close();
