import { start } from './lib.mjs'; import fs from 'fs'; 
const HERE = new URL('.', import.meta.url).pathname, OUT = HERE + 'out', MINI = HERE + '../../../fixtures/public/mini.wmconfig.json'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
const { b, x, p, errs } = await start(500, 1083); p.setDefaultTimeout(4000);
// a stand-in for the Android side
await x.addInitScript(() => { const s = window.__sent = []; window.__files = {}; window.Android = { info: () => JSON.stringify({ keyboard: 'com.wasimaster.wmkeyboard', version: '0.6.9rc1', folder: 'Documents/WM', top: 36, bottom: 16 }), open() {}, pickFolder() {}, refresh() {}, send: (n, t) => { s.push([n, t]); return ''; }, save() {}, put: t => { window.__state = t; }, get: () => '', link: () => '', ready() {}, buzz() {}, take: id => window.__files[id] }; });
await p.goto(new URL('../dist/index.html', import.meta.url).href); await p.waitForSelector('.key');
const open = (name, f) => p.evaluate(([n, t]) => { window.__files.a = t; window.studio.on('file', JSON.stringify({ id: 'a', name: n })); }, [name, fs.readFileSync(f, 'utf8')]);
const box = async s => { const r = await p.locator(s).boundingBox(); return { ...r, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; };
const row = (r) => p.locator(`.key[data-a^="${r}:"]`).evaluateAll(e => e.map(k => k.innerText.trim().split('\n').pop()));
const count = async () => +(await p.locator('.head em').innerText().catch(() => '0'));
const send = async tag => { await p.click('.head >> text=Send'); const n = await p.locator('.file').count(); const list = await p.locator('.changes li').allInnerTexts(); for (let i = 0; i < n; i++) await p.locator('.file').nth(i).locator('.btn').first().click(); const s = await p.evaluate(() => window.__sent.splice(0)); s.forEach(([n, t]) => fs.writeFileSync(`${OUT}/${tag}-${n}`, t)); await p.click('text=Yes, it’s in'); await p.click('[aria-label=Close]'); console.log(tag, JSON.stringify(list), s.map(x => x[0])); return s; };
const ok = (n, c) => { console.log(c ? 'pass' : 'FAIL', n); if (!c) process.exitCode = 1; };

// 1. starting from nothing: the shipped QWERTY
let k = await box('[data-a="0:4"]'); await p.mouse.click(k.cx, k.cy);
let h = await box('.pull'); const before = (await box('[data-a="0:4"]')).width;
await p.mouse.move(h.cx, h.cy); await p.mouse.down(); await p.mouse.move(h.cx + 30, h.cy, { steps: 6 }); await p.mouse.up();
ok('lime handle widens the key', +(await p.locator('output.big').innerText()) > 1.3); ok('one undo step for the whole pull', await count() === 1);
await p.click('[aria-label=Undo]'); ok('undo puts it back', await count() === 0 && Math.abs((await box('[data-a="0:4"]')).width - before) < 0.5);
k = await box('[data-a="0:0"]'); const to = await box('[data-a="1:4"]');
await p.mouse.move(k.cx, k.cy); await p.mouse.down(); await p.waitForTimeout(380); await p.mouse.move(to.cx - 8, to.cy, { steps: 8 }); await p.mouse.up();
ok('hold and drag moves q to row two', (await row(1)).join('') === 'asdfqghjkl' && (await row(0)).join('') === 'wertyuiop');
await p.click('.board', { position: { x: 2, y: 1 } }).catch(() => {}); await p.click('nav >> text=Keys');
const chip = await box('.chip >> text=Tab'), dest = await box('[data-a="3:1"]');
await p.mouse.move(chip.cx, chip.cy); await p.mouse.down(); await p.mouse.move(dest.x - 2, dest.cy, { steps: 8 }); await p.mouse.up();
ok('a new Tab key drops on the bottom row', (await row(3))[1] === 'Tab');
await p.click('text=Hold >> nth=0'); await p.fill('#hold-add', '← →'); await p.click('text=Add >> nth=-1'); ok('hold list takes two at once', await p.locator('.tile').count() === 2);
await p.click('nav >> text=Keys'); await p.click('text=Several'); for (const a of ['0:0', '0:1', '0:2']) await p.click(`[data-a="${a}"]`); await p.click('text=Wider'); ok('several keys widen together', (await p.locator('h2').first().innerText()) === '3 keys picked');
const m1 = await box('[data-a="2:1"]'), m2 = await box('[data-a="2:5"]'); await p.mouse.move(m1.cx, m1.cy); await p.mouse.down(); await p.mouse.move(m2.cx, m2.cy, { steps: 14 }); await p.mouse.up(); ok('a drag paints a selection', (await p.locator('h2').first().innerText()) === '8 keys picked');
await send('scratch');
ok('nothing left to send afterwards', await count() === 0);

// 2. a backup with a layout, a theme and settings
await open('mini.wmconfig.json', MINI); await p.waitForTimeout(100);
const layoutName = await p.locator('.name').innerText(); console.log('opened layout', layoutName);
await p.click('[data-a="0:1"]'); await p.click('.seg >> text=Key'); await p.fill('#key-label', 'ß');
await p.click('nav >> text=Theme'); const sp = await box('[data-a="1:2"]'); await p.mouse.click(sp.cx, sp.cy); await p.click('.sw button >> nth=8');
await p.click('nav >> text=Size'); const gr = await box('.grip'); await p.mouse.move(gr.cx, gr.cy); await p.mouse.down(); await p.mouse.move(gr.cx, gr.cy - 40, { steps: 8 }); await p.mouse.up();
await p.click('nav >> text=Settings'); await p.fill('#find', 'autocorrect'); await p.locator('.onoff button').first().click();
await p.click('.head >> text=Send'); await p.click('[aria-label=Close]');
await send('backup');
// 3. a settings-only read: a theme edit must go as its own file
const cfg = JSON.parse(fs.readFileSync(MINI)); delete cfg.sections.themes; fs.writeFileSync(OUT + '/_noth.json', JSON.stringify(cfg));
await open('wm-keyboard-export.json', OUT + '/_noth.json'); await p.click('nav >> text=Theme'); await p.click('.sw button >> nth=6'); await p.click('nav >> text=Size'); await p.click('[aria-label="More: Key height"]'); await send('nothemes'); fs.rmSync(OUT + '/_noth.json');
// 4. the real keyboard opening must not move the tools
await p.click('nav >> text=Keys'); await p.click('[data-a="0:1"]'); const y0 = (await box('nav')).y; await p.evaluate(() => window.studio.on('ime', '334')); await p.waitForTimeout(60); const y1 = (await box('nav')).y; ok(`tools stay put when the keyboard opens (${y0} to ${y1})`, Math.abs(y1 - y0) <= 14); await p.evaluate(() => window.studio.on('ime', '0'));
// 5. every action: each has a demo that plays, and can be put on a key
await open('mini.wmconfig.json', MINI); await p.click('nav >> text=Keys'); await p.click('text=See what keys can do'); await p.waitForSelector('.act');
const acts = await p.locator('.act').count(), ids = new Set(), stuck = [];
for (let i = 0; i < acts; i++) {
  await p.locator('.act').nth(i).click(); const d = p.locator('.sheet .demo'), id = await d.getAttribute('data-demo'); ids.add(id);
  if (process.env.SHOTS) { await p.waitForTimeout(1300); const n = p.locator('.sheet .d-box'); for (let j = 0; j < 3; j++) { await n.screenshot({ path: `${process.env.SHOTS}/${String(i).padStart(3, '0')}-${id.replace(/\W/g, '_')}-${j}.png` }); await p.waitForTimeout(1200); } }
  else { await p.waitForFunction(() => +document.querySelector('.sheet .demo').dataset.frame > 0, null, { timeout: 2500 }).catch(() => stuck.push(id)); }
}
ok(`all ${acts} demos are different and play (195)`, acts === 195 && ids.size === 195 && !stuck.length); if (stuck.length) console.log(stuck);
await p.fill('#find-act', 'torch'); ok('search finds the torch', (await p.locator('.act b').allInnerTexts()).join() === 'Torch'); await p.fill('#find-act', ''); await p.click('.sheet .d-box'); ok('a tap pauses', await p.locator('.d-pause').count() === 1); await p.click('[aria-label=Close]');
const usable = []; let done = 0;
{ const spots = ['0:0', '0:1', '0:2', '0:3', '0:4', '0:5', '0:6', '0:7', '0:8', '0:9', '1:0', '1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7', '1:8'].slice(0, await p.locator('.key[data-a^="0:"], .key[data-a^="1:"]').count());
  let left = true;
  while (left) { for (const a of spots) { if (!await p.locator(`[data-a="${a}"]`).count()) continue;
    await p.click('nav >> text=Keys'); await p.click(`[data-a="${a}"]`); await p.click('.seg >> text=Does'); await p.click('text=Choose from all'); await p.waitForSelector('.act');
    let used = false; for (; done < acts && !used; done++) { await p.locator('.act').nth(done).click(); const b = p.locator('text=Use on this key'); if (await b.count()) { usable.push(await p.locator('.sheet .demo').getAttribute('data-demo')); await b.click(); used = true; } else if (await p.locator('text=This key does this now').count()) usable.push('same'); }
    if (!used) { await p.click('[aria-label=Close]'); left = false; break; } } await send(`acts${String(done).padStart(3, '0')}`); } }
ok(`186 actions can be put on a key (${usable.length})`, usable.length === 186);
{ const { b: b2, p: q } = await start(500, 1083, { reducedMotion: 'reduce' }); await q.goto(new URL('../dist/index.html', import.meta.url).href); await q.click('text=See what keys can do'); await q.waitForTimeout(1800); const f0 = await q.locator('.sheet .demo').getAttribute('data-frame'); await q.click('.sheet >> text=Next'); ok('with motion turned off nothing moves until Next', f0 === '0' && await q.locator('.sheet .demo').getAttribute('data-frame') === '1'); await b2.close(); }
await open('bad.json', HERE + '../package.json'); ok('a wrong file is refused in words', /not a WM Keyboard/.test(await p.locator('.toast').innerText()));
await p.waitForTimeout(900); ok('work is kept', (await p.evaluate(() => window.__state?.length)) > 1000);
ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await b.close();
