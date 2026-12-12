// file: scripts/audit-chrome.mjs
// Drives headless Chrome over the DevTools protocol for the CSS audit.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const cache = join(homedir(), '.cache/ms-playwright');
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', ...(existsSync(cache) ? readdirSync(cache).filter(d => d.startsWith('chromium-')).sort().reverse().map(d => join(cache, d, 'chrome-linux64/chrome')) : [])].find(p => p && existsSync(p));
if (!chrome) throw new Error('No Chrome found. Set CHROME to a Chrome or Chromium binary, or install google-chrome.');

// The probe runs in real time over the DevTools protocol. It used to run under --virtual-time-budget with
// --dump-dom, where timers race ahead of rendering: a ResizeObserver could miss a whole wait, so the settle
// check saw stale frames as flicker on CI, and locally Chrome dumped the page before the probe had finished.
export async function probeAt(profile, width, url) {
  const proc = spawn(chrome, ['--headless', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=0', `--window-size=${width},900`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let log = '';
  try {
    const ws = await new Promise((ok, fail) => {
      proc.stderr.on('data', d => { log += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(log); if (m) ok(m[1]); });
      proc.on('exit', () => fail(new Error(`Chrome exited before it opened DevTools.\n${log.slice(-600)}`)));
    });
    const targets = await (await fetch(`http://${new URL(ws).host}/json/list`)).json(), page = targets.find(t => t.type === 'page');
    const sock = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map(); let id = 0;
    await new Promise((ok, fail) => { sock.onopen = ok; sock.onerror = () => fail(new Error('Could not reach the page over DevTools.')); });
    sock.onmessage = e => { const msg = JSON.parse(e.data); waiting.get(msg.id)?.(msg); waiting.delete(msg.id); };
    const send = (method, params = {}) => new Promise(ok => { waiting.set(++id, ok); sock.send(JSON.stringify({ id, method, params })); });
    await send('Page.navigate', { url });
    for (const until = Date.now() + 600000; Date.now() < until; await new Promise(r => setTimeout(r, 500))) {
      const v = (await send('Runtime.evaluate', { expression: "document.getElementById('audit')?.textContent ?? ''" })).result?.result?.value;
      if (v) return sock.close(), v;
    }
    throw new Error(`The probe produced no result in 10 minutes at ${width} wide.\n${log.slice(-600)}`);
  } finally { if (proc.exitCode === null) { proc.kill(); await new Promise(r => proc.once('exit', r)); } }   // the next width reuses the profile, so wait for its lock to go
}
