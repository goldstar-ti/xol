// The size of the app itself: presets, sliders, more settings in view, and all of it remembered. The drawn keyboard must not move.
import { app, ok, to } from './lib.mjs';
const { b, p, errs, box } = await app(), seen = () => p.locator('.fitbar .last b').innerText().then(t => parseInt(t));
await to(p, 'Settings'); const key = JSON.stringify(await box('.map .key')); await p.click('[aria-label="Size of this app"]'); const n = {};
for (const f of ['Roomy', 'Normal', 'Compact', 'Dense']) { await p.click(`.fitbar >> text=${f}`); await p.waitForTimeout(220); n[f] = await seen(); }
ok(`denser shows more (${JSON.stringify(n)})`, n.Dense > n.Compact && n.Compact > n.Normal && n.Normal >= n.Roomy);
ok('the drawn keyboard keeps its real size', JSON.stringify(await box('.map .key')) === key);
await p.click('.fitbar >> text=Normal'); const size = () => p.locator('.s .nm').first().evaluate(e => parseFloat(getComputedStyle(e).fontSize)), high = async s => (await box(s)).height;
const slide = async (name, x) => { const t = await box(`.fitbar [aria-label="${name}"]`); await p.mouse.move(t.x + t.width / 2, t.cy); await p.mouse.down(); await p.mouse.move(t.x + t.width * x, t.cy, { steps: 5 }); const y = (await box(`.fitbar [aria-label="${name}"]`)).y; await p.mouse.up(); return y === t.y; };
const a = await size(), h = await high('.head .btn'); ok('a slider stays under the finger as the page changes', await slide('Text size', 0.95) && await slide('Button padding', 0.05)); ok('text size and button padding change on their own', await size() > a && await high('.head .btn') < h);
await p.click('.fitbar >> text=Dense'); await p.click('.fitbar >> .onoff >> text=Off'); await p.waitForTimeout(200); ok(`without the line of help there is room for more (${await seen()})`, await seen() > n.Dense && !await p.locator('.s .help:not(.must)').first().isVisible());
await p.click('.fitbar [aria-label=Done]'); await p.waitForTimeout(900); const over = []; for (const t of ['Settings', 'Looks', 'Size', 'Keys', 'Home']) { await to(p, t); if (await p.evaluate(() => { const m = document.querySelector('main'); return m.scrollWidth > m.clientWidth + 1; })) over.push(t); } ok(`nothing runs off the side (${over})`, !over.length);
const kept = await p.evaluate(() => JSON.parse(window.__state).fit); ok(`it is remembered ${JSON.stringify(kept)}`, kept.text === 13 && kept.pad === 1 && kept.help === false);
// The keyboard folds away from both bars, its room goes to the settings, and touching a part brings it back
await to(p, 'Settings'); await p.waitForTimeout(150); const list = async () => (await box('.list')).height, tall = await list(); await p.click('[aria-label="Hide the keyboard"]'); await p.waitForTimeout(250); const more = await list(), many = await p.locator('.s').count();
ok(`hiding the keyboard gives its room to settings (${Math.round(tall)} to ${Math.round(more)} px, ${many} settings)`, more > tall * 1.6 && many > 14 && !await p.locator('.map').count());
await p.click('.scenes >> text=Keyboard'); await p.waitForTimeout(150); ok('the Keyboard button brings it back', await p.locator('.map').count() === 1);
await to(p, 'Keys'); await p.waitForTimeout(100); const tray = await p.locator('.tray .chip').evaluateAll(e => new Set(e.map(x => Math.round(x.getBoundingClientRect().top))).size); ok(`the add buttons take one line, with settings under them (${tray})`, tray === 1 && await p.locator('.panel .s').count() > 5);
ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await b.close();
