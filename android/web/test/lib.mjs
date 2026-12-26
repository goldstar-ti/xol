// CHROME names a browser to use instead of Playwright's own.
import { chromium } from '@playwright/test';
import fs from 'fs';
export const start = async (w = 500, h = 1083, extra = {}) => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'], headless: true }); const x = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...extra }); const p = await x.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text())); return { b, x, p, errs }; };

const HERE = new URL('.', import.meta.url).pathname;
export const OUT = HERE + 'out', MINI = HERE + '../../../fixtures/public/mini.wmconfig.json', DATA = HERE + '../src/data/';
export const ok = (n, c) => { console.log(c ? 'pass' : 'FAIL', n); if (!c) process.exitCode = 1; };
// The built page at the phone's size, with a stand-in for the Android side, and the few things every test does with it.
export async function app() {
  fs.mkdirSync(OUT, { recursive: true });
  const { b, x, p, errs } = await start(500, 1083); p.setDefaultTimeout(4000);
  await x.addInitScript(() => { const s = window.__sent = []; window.__files = {}; window.Android = { info: () => JSON.stringify({ keyboard: 'com.wasimaster.wmkeyboard', version: '0.6.9rc1', folder: 'Documents/WM', top: 36, bottom: 16 }), open() {}, pickFolder() {}, refresh() {}, send: (n, t) => { s.push([n, t]); return ''; }, save() {}, put: t => { window.__state = t; }, get: () => '', link: r => { window.__link = r; return ''; }, ready() {}, buzz() {}, take: id => window.__files[id] }; });
  await p.goto(new URL('../dist/index.html', import.meta.url).href); await p.waitForSelector('.key');
  const open = (name, f) => p.evaluate(([n, t]) => { window.__files.a = t; window.studio.on('file', JSON.stringify({ id: 'a', name: n })); }, [name, fs.readFileSync(f, 'utf8')]);
  const box = async s => { const r = await p.locator(s).first().boundingBox(); return { ...r, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; };
  const send = async tag => { await p.click('.head >> text=Send'); const n = await p.locator('.file').count(); const list = await p.locator('.changes li').allInnerTexts(); for (let i = 0; i < n; i++) await p.locator('.file').nth(i).locator('.btn').first().click(); const s = await p.evaluate(() => window.__sent.splice(0)); s.forEach(([n, t]) => fs.writeFileSync(`${OUT}/${tag}-${n}`, t)); await p.click('text=Yes, it’s in'); await p.click('[aria-label=Close]'); console.log(tag, JSON.stringify(list), s.map(x => x[0])); return s; };
  return { b, x, p, errs, open, box, send, to: t => to(p, t) };
}
// Home has doors, every other screen has the bar.
const DOOR = { Looks: 'How it looks', Size: 'Size and spacing', Keys: 'Keys', Settings: 'What it does' };
export const to = async (p, t) => { if (t === 'Home') return p.click('nav .to-home'); if (await p.locator('.doors').count()) return p.click(`.doors b:text-is("${DOOR[t]}")`); return p.click(`nav >> text=${t}`); };
