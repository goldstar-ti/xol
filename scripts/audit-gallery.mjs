// file: scripts/audit-gallery.mjs
// Fails, naming the class, when a .wb- class defined in wb-controls.css or wb-widgets.css matches no element at /xol/?gallery.
import { readFileSync } from 'node:fs';
import { probeAt } from './audit-chrome.mjs';

export const galleryClasses = () => [...new Set(['wb-controls', 'wb-widgets'].flatMap(f =>
  [...readFileSync(`src/styles/${f}.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(wb-[a-z0-9-]+)/g)].map(m => m[1])))];

const probe = classes => (async () => {
  for (let i = 0; i < 400 && !document.querySelector('[data-gallery]'); i++) await new Promise(r => setTimeout(r, 25));
  return { missing: classes.filter(c => !document.querySelector(`.${c}`)) };
})();

export const gallerySource = () => `<script>(${probe})(${JSON.stringify(galleryClasses())}).then(r => r, e => ({ error: String(e) })).then(r => { const p = document.createElement('pre'); p.id = 'audit'; p.textContent = btoa(JSON.stringify(r)); document.body.append(p); });</script>`;

export async function galleryCheck(profile, base) {
  const r = JSON.parse(Buffer.from(await probeAt(profile, 1280, `${base}?gallery`), 'base64').toString('utf8'));
  if (r.error) throw new Error(`The gallery probe failed: ${r.error}`);
  return r.missing.map(c => `The gallery shows no element with .${c}. Add one to src/ui/Gallery.tsx or delete the class.`);
}
