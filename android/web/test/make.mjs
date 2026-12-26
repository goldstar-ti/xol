// Make a theme: every mix can be read, a kept colour stays, a picture gives its own colours, and Keep writes a theme WM Keyboard can take.
import fs from 'fs';
import { app, ok, MINI } from './lib.mjs';
const { b, p, errs, open, to } = await app(); await open('mini', MINI);
const N = c => { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; }, L = c => c.slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const R = (a, c) => { const x = L(a), y = L(c); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const state = () => p.evaluate(() => JSON.parse(window.__state)), tab = t => p.click(`.mk-seg >> text=${t}`), swatch = i => p.locator('.mk-c i').nth(i).evaluate(e => getComputedStyle(e).backgroundColor);
await to('Looks'); await p.click('.looks >> text=Make a theme'); await p.waitForSelector('.mk-grid');
ok('six mixes', await p.locator('.mk-grid button').count() === 6);

// Whatever the colour, the mix, and light or dark: labels on flat keys can be read, and Enter stands apart from the backdrop.
let low = 99, enter = 99, alike = 0, n = 0;
for (const h of ['#7fffd4', '#b6f23a', '#7a5cff', '#c0271f', '#ffffff', '#0e1a1f', '#888888']) {
  await tab('Colour'); await p.fill('#hex', h); await tab('Mixes');
  for (const m of ['Light', 'Dark']) for (const s of ['Soft', 'Clear', 'Strong']) {
    await p.click(`.mk-row >> text=${m}`); await p.click(`.mk-row >> text=${s}`);
    for (const x of await p.locator('.mk-grid .mini').evaluateAll(l => l.map(e => { const i = [...e.querySelectorAll('i')], c = j => getComputedStyle(i[j]); return { board: getComputedStyle(e).backgroundColor, key: c(0).backgroundColor, text: c(0).color, mod: c(5).backgroundColor, mt: c(5).color, enter: i.at(-1).style.backgroundColor, et: i.at(-1).style.color }; }))) {
      n++; low = Math.min(low, R(N(x.text), N(x.key)), R(N(x.mt), N(x.mod))); enter = Math.min(enter, R(N(x.et), N(x.enter))); const [e, o] = [N(x.enter), N(x.board)]; if (Math.hypot(e[0] - o[0], e[1] - o[1], e[2] - o[2]) < 40) alike++;
    }
  }
}
ok(`${n} mixes, letters at least ${low.toFixed(1)} to 1`, n === 252 && low >= 6.9); ok(`Enter at least ${enter.toFixed(1)} to 1`, enter >= 4.4); ok(`Enter never the colour of the backdrop (${alike})`, alike === 0);

// Colours can be kept, and Shuffle leaves those alone.
await tab('Colour'); await p.click('.mk-body .seg >> text=Accent'); await p.fill('#hex', '#ef5b3f'); await tab('Mixes'); await p.click('.mk-row >> text=Light');
const was = await swatch(2); for (let i = 0; i < 6; i++) await p.click('text=Shuffle'); ok('a kept colour stays through Shuffle', await swatch(2) === was && was === 'rgb(239, 91, 63)');
const now = await p.locator('.mk-grid').innerHTML(); await p.click('text=Shuffle'); await p.click('[aria-label="Go back one"]'); ok('and one step back brings the last one back', await p.locator('.mk-grid').innerHTML() === now);
await p.locator('.mk-l').nth(2).click(); ok('a colour can be let go', (await p.locator('.mk-l').nth(2).innerText()).includes('Free'));

// Tapping the keyboard picks the colour to change.
await p.locator('.key[data-a]').filter({ hasText: /g$/ }).first().click(); ok('a tap on a letter opens the Keys colour', await p.locator('.mk-body .seg [aria-pressed=true]').innerText() === 'Keys');

// Every drawn backdrop keeps letters readable, and is drawn.
await tab('Backdrop'); const arts = await p.locator('.mk-arts button').allInnerTexts(); let worst = 99;
for (const a of arts.slice(1, -1)) { await p.click(`.mk-arts >> text=${a}`); worst = Math.min(worst, +(await p.locator('.mk-bar small').innerText()).match(/[\d.]+/)[0]); }
ok(`${arts.length - 2} drawings, letters at least ${worst} to 1`, arts.length === 12 && worst >= 4.5);

// A picture: its colours come out of it, and the keyboard wears it.
const pic = await p.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 600, height: 900 }), g = c.getContext('2d'); g.fillStyle = '#204a87'; g.fillRect(0, 0, 600, 900); g.fillStyle = '#f5e9d0'; g.fillRect(0, 500, 600, 400); g.fillStyle = '#e8590c'; g.beginPath(); g.arc(300, 420, 70, 0, 7); g.fill(); return c.toDataURL('image/png'); });
await p.evaluate(t => { window.__files.pic = t; window.studio.on('picture', 'pic'); }, pic); await p.waitForSelector('text=Use its colours'); await p.waitForTimeout(500);
await tab('Colour'); const cs = await p.locator('.sw').first().locator('button').evaluateAll(l => l.map(e => getComputedStyle(e).backgroundColor)), hasIt = c => cs.some(x => Math.hypot(...N(x).slice(0, 3).map((v, i) => v - c[i])) < 26);
ok(`its three colours are found (${cs.length})`, hasIt([32, 74, 135]) && hasIt([245, 233, 208]) && hasIt([232, 89, 12]));
ok('the keyboard wears it', (await p.locator('.foot').evaluate(e => e.style.backgroundImage)).includes('data:image/webp'));
ok('and letters stay readable on it', +(await p.locator('.mk-bar small').innerText()).match(/[\d.]+/)[0] >= 4.5);

// Keep: two themes, one change to undo, and a file with the picture in it.
await p.click('.mk-bar >> text=Keep'); await p.fill('.mk-keep input', 'Test one'); await p.click('text=Light by day, dark by night'); await p.click('text=Keep and use'); await p.waitForSelector('.parts'); await p.waitForTimeout(1000);
let s = await state(); const own = s.doc.themes.filter(t => t.name.startsWith('Test one'));
ok('a light and a dark one are kept', own.length === 2 && own.some(t => t.dark) && own.some(t => !t.dark) && s.doc.settings.keyboard_theme_id.value === own[0].id);
ok('they take turns by day and night', s.doc.settings.auto_theme_enabled.value === true && s.doc.settings.auto_theme_light_id.value === own.find(t => !t.dark).id && s.doc.settings.auto_theme_dark_id.value === own.find(t => t.dark).id);
ok('the picture travels in the theme, and the draft’s own field does not', own.every(t => t.backgroundImageBase64?.startsWith('UklGR') && !('previewImage' in t) && (t.boardBackground >>> 24) < 255));
// WM Keyboard's own list of theme fields.
const known = new Set(Object.keys(JSON.parse(fs.readFileSync(new URL('../src/data/builtin-themes.json', import.meta.url)))[0]).concat(['backgroundImageBase64', 'backgroundPhoto', 'keyOverrides', 'assets'])), src = fs.readFileSync(new URL('../../../src/schema/theme.fields.json', import.meta.url), 'utf8');
ok('only fields WM Keyboard has', Object.keys(own[0]).every(k => known.has(k) || src.includes(`"${k}"`)));
await p.click('[aria-label=Undo]'); await p.waitForTimeout(1000); s = await state(); ok('one Undo takes it all back', !s.doc.themes.some(t => t.name.startsWith('Test one')) && !s.doc.settings.auto_theme_light_id);
await to('Looks'); await p.click('.looks >> text=Make a theme'); ok('and it is still here to carry on with', await p.locator('.mk-c').count() === 3 && s.make.art === 'photo');
// Find a photo, with a stand-in for the keyboard's own search.
const says = (e, a) => p.evaluate(([e, a]) => window.studio.on(e, a), [e, JSON.stringify(a)]), asks = () => p.evaluate(() => window.__asks), shot = (id, by) => ({ id, thumb: `data:image/svg+xml,<svg/>#${id}`, by, colour: '#88aabb', alt: 'Dunes' });
await p.evaluate(() => { const a = window.__asks = []; Object.assign(window.Android, { photos: t => a.push(JSON.parse(t)), photo: id => a.push({ id }), link: r => { a.push({ link: r }); return ''; } }); });
await tab('Backdrop'); await p.click('.mk-body >> text=Find a photo'); await p.waitForTimeout(600); let a = await asks(); ok('it searches as it opens, with a colour', a.length === 1 && a[0].q === 'minimal' && a[0].page === 1 && !!a[0].colour);
await p.locator('.finder input').press('End'); await p.locator('.finder input').pressSequentially(' sky', { delay: 60 }); await p.waitForTimeout(600); a = await asks(); ok('typing is one search, once it stops', a.length === 2 && a[1].q === 'minimal sky');
await says('photos', { page: 1, own: false, why: 'key' }); await p.click('text=Open Photos'); ok('without a key it says where one goes', (await asks()).at(-1).link === 'photos');
await says('photos', { page: 1, own: true, more: true, items: [shot('u:1', 'Ann Example'), shot('u:2', 'Bo Example')] }); await p.click('text=More photos'); ok('more asks for the next page', (await asks()).at(-1).page === 2);
await says('photos', { page: 2, own: true, more: false, items: [shot('u:2', 'Bo Example'), shot('u:3', 'Cy Example')] }); await p.waitForSelector('.mk-shots button >> nth=2'); const who = await p.locator('.mk-shots small').allInnerTexts(); ok('each shows who took it, once', who.join() === 'Ann Example,Bo Example,Cy Example');
await p.click('.mk-shots button >> nth=2'); ok('a tap asks for that one', (await asks()).at(-1).id === 'u:3');
const credit = { provider: 'unsplash', photoId: '3', photographer: 'Cy Example', photographerUrl: 'https://example.com/cy', photoUrl: 'https://example.com/3', altText: 'Dunes', avgColor: '#88aabb' };
await p.evaluate(([src, credit]) => { window.__files.ph = JSON.stringify({ src, credit }); window.studio.on('photo', 'ph'); }, [pic, credit]); await p.waitForSelector('text=Photo by Cy Example on Unsplash'); ok('it goes behind the keys, with its name', true); await p.waitForTimeout(400);
await p.click('.mk-bar >> text=Keep'); await p.fill('.mk-keep input', 'Test two'); await p.click('text=Keep and use'); await p.waitForSelector('.parts'); await p.waitForTimeout(1000); s = await state(); ok('and the theme keeps who took it', s.doc.themes.filter(t => t.name.startsWith('Test two')).every(t => JSON.stringify(t.backgroundPhoto) === JSON.stringify(credit)) && s.doc.themes.some(t => t.name.startsWith('Test two')));
ok('no errors', errs.length === 0); if (errs.length) console.log(errs); await b.close();
