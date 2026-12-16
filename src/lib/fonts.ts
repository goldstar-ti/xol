// Font loading for the reading settings. Each Fontsource stylesheet is its own chunk, fetched the first time its font is chosen.
import { FONTS, type Face } from './reading';

const CSS: Record<string, () => Promise<unknown>> = {
  interface: () => import('@fontsource-variable/figtree/wght.css'),
  'roboto-flex': () => import('@fontsource-variable/roboto-flex/full.css'),
  literata: () => import('@fontsource-variable/literata/opsz.css'),
  atkinson: () => import('@fontsource-variable/atkinson-hyperlegible-next/wght.css'),
};
const done = new Map<string, Promise<void>>();

export function loadFont(id: Face): Promise<void> {
  const load = CSS[id];
  if (!load) return Promise.resolve();
  const cached = done.get(id);
  if (cached) return cached;
  const got = load().then(() => document.fonts.load(`1em '${FONTS[id as keyof typeof FONTS].face}'`)).then(() => undefined);
  done.set(id, got);
  got.catch(() => done.delete(id));
  return got;
}

const SAMPLE = 'mmmmmmmmmmlli WwQq1';
// An installed font changes the width of the sample against at least one of the two plain fallbacks.
export function installed(name: string): boolean {
  const c = document.createElement('canvas').getContext('2d'), n = name.replace(/["\\]/g, '').trim();
  if (!c || !n) return false;
  const width = (f: string) => { c.font = `48px ${f}`; return c.measureText(SAMPLE).width; };
  return width(`"${n}", monospace`) !== width('monospace') || width(`"${n}", serif`) !== width('serif');
}
