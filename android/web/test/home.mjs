// The start screen, the way back to it, and the keyboard that redraws while a look is tuned.
import { app, ok, to } from './lib.mjs';
const { b, p, errs, box, send } = await app(), back = () => p.evaluate(() => window.studio.back?.() ?? window.studio.on('back', '')), tabs = async () => p.locator('nav [aria-current]').innerText();
ok('it opens on Home, with four doors, one search and the ask', await p.locator('.doors button').count() === 4 && await p.locator('.ask:not(.how)').count() === 1 && await p.locator('.how').count() === 1 && await tabs() === 'Home');
const at = []; for (const t of ['Looks', 'Size', 'Keys', 'Settings']) { const h = await box('nav .to-home'); at.push(`${h.x | 0},${h.y + h.height | 0}`); await to(p, t); at.push(`${(await box('nav .to-home')).x | 0}`); await p.click('nav .to-home'); }
ok(`Home never moves sideways, and is on every screen (${[...new Set(at.map(x => x.split(',')[0]))]})`, new Set(at.map(x => x.split(',')[0])).size === 1);
await p.tap('.live [data-part=del]'); ok('touching a key on Home opens it', (await p.locator('.part b').innerText()).startsWith('Delete'));
await p.click('nav .to-home'); ok('Home offers the way back', (await p.locator('nav .was').innerText()).includes('delete')); await p.click('nav .was'); ok('and it goes there', (await p.locator('.part b').innerText()).startsWith('Delete'));
await p.click('nav .to-home'); await p.click('.doors >> text=How it looks'); await p.click('.looks >> text=Toolbar');
const drag = async (k, n) => { const s = await box(`[data-k=${k}] .thin`); await p.mouse.move(s.x + 3, s.cy); await p.mouse.down(); await p.mouse.move(s.x + n, s.cy, { steps: 6 }); return () => p.mouse.up(); };
await p.click('[data-k=toolbar_greedy] >> text=Fixed size'); const tool = '.live [data-z=tool] >> nth=1', gap = async () => (await box('.live [data-z=tool] >> nth=2')).x - (await box(tool)).x;
const g0 = await gap(); let up = await drag('toolbar_tool_width', 70); ok('the toolbar redraws while the finger is still down', await gap() > g0 + 10); ok('and what is changing is marked', await p.locator('.live style').count() === 1); ok('the slider stays under the finger', Math.abs((await box('[data-k=toolbar_tool_width] .thin u')).cx - ((await box('[data-k=toolbar_tool_width] .thin')).x + 70)) < 8); await up();
await p.waitForTimeout(1000); ok('the mark goes away to judge the look', await p.locator('.live style').count() === 0);
const now = await gap(), c = await box('.cmp'); await p.mouse.move(c.cx, c.cy); await p.mouse.down(); await p.waitForTimeout(60); const old = await gap(); ok('hold shows how it was', await p.locator('.was').count() === 1 && Math.abs(old - now) > 10); await p.mouse.up(); await p.waitForTimeout(60); ok('and letting go comes back', Math.abs(await gap() - now) < 0.5);
await up; up = await drag('toolbar_strip_tool_gap', 80); await up(); ok('space beside each button shows on the suggestion strip', (await p.locator('.live [data-z=gap]').first().evaluate(e => getComputedStyle(e).paddingLeft)) !== '0px');
await p.click('[data-k=toolbar_tool_width] .nm'); ok('a tap opens the full help', (await p.locator('.more').innerText()).length > 120); await p.click('[data-k=toolbar_tool_width] >> text=Pin to Home');
await back(); await back(); await back(); ok('Back goes up a level at a time and ends at Home', await tabs() === 'Home' || (await back(), await tabs() === 'Home'));
ok('Home shows what is pinned, what to carry on with, and what is not sent', await p.locator('.home .s').count() === 1 && await p.locator('.line').count() >= 2);
await to(p, 'Looks'); const s = (await send('home')).map(f => JSON.parse(f[1])).map(f => f.settings ?? f.sections.settings)[0]; ok(`sent ${JSON.stringify(s)}`, s.toolbar_greedy.value === false && s.toolbar_scrollable.value === false && Number.isInteger(s.toolbar_tool_width.value) && s.toolbar_tool_width.type === 'int');
ok('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 4)); await b.close();
