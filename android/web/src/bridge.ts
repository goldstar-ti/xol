import type { Has } from './addons';
// The Android side, or a stand-in when the same page runs in a browser.
export type Info = { app: boolean; keyboard: string; version: string; folder: string; top: number; bottom: number; still?: boolean };
type Native = {
  info(): string; open(): void; pickFolder(): void; refresh(): void; send(name: string, text: string): string; save(name: string, text: string): void;
  ready(): void; put(text: string): void; get(): string; ask(text: string): string; clip(): string; link(route: string): string; buzz(): void; take(id: string): string; picture?(): void; addons?(ids: string, sure: boolean): void; addonsStop?(): void; addonsSet?(ids: string, on: boolean): void; photos?(ask: string): void; photo?(id: string): void;
};
declare global { interface Window { Android?: Native; studio: { on(event: string, arg: string): void; back(): boolean } } }
const A = () => window.Android;
/** One page of a photo search. why: 'key' when no photo service is set up, else what went wrong. own: they come from Unsplash. */
export type Found = { page: number; own?: boolean; more?: boolean; why?: string; items?: { id: string; thumb: string; by: string; colour: string; alt: string }[] };
/** Who took a photo, in the words WM Keyboard keeps on a theme. */
export type Credit = { provider: string; photoId: string; photographer: string; photographerUrl: string; photoUrl: string; altText: string; avgColor: string };
type Events = { file: (name: string, text: string) => void; error: (msg: string) => void; ime: (px: number) => void; bars: (top: number, bottom: number) => void; back: () => boolean; folder: () => void; /** How the add-ons stand. */ addons: (all: Record<string, Has>) => void; /** They would use mobile data. */ metered: () => void; /** A picture chosen on the phone, as a data address. */ picture: (src: string) => void; photos: (r: Found) => void; photo: (r: { src: string; credit: Credit }) => void; };
export const events: Partial<Events> = {};
window.studio = { on(event, arg) {
  if (event === 'file') { const { id, name } = JSON.parse(arg); events.file?.(name, A()!.take(id)); }
  else if (event === 'picture') events.picture?.(A()!.take(arg));
  else if (event === 'photos') events.photos?.(JSON.parse(arg));
  else if (event === 'photo') events.photo?.(JSON.parse(A()!.take(arg)));
  else if (event === 'addons') events.addons?.(JSON.parse(arg));
  else if (event === 'addonsMetered') events.metered?.();
  else if (event === 'ime') events.ime?.(+arg);
  else if (event === 'bars') { const [t, b] = arg.split(',').map(Number); events.bars?.(t, b); }
  else if (event === 'error') events.error?.(arg);
  else if (event === 'folder') events.folder?.();
}, back: () => events.back?.() ?? false };
const KEY = 'studio.state';
export const bridge = {
  info: (): Info => (A() ? { app: true, ...JSON.parse(A()!.info()) } : { app: false, keyboard: '', version: '', folder: '', top: 0, bottom: 0 }),
  open() {
    if (A()) return A()!.open();
    const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    i.onchange = async () => { const f = i.files?.[0]; if (f) events.file?.(f.name, await f.text()); };
    i.click();
  },
  /** Chooses a picture from the phone. It stays on the phone. */
  picture() {
    if (A()?.picture) return A()!.picture!();
    const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
    i.onchange = () => { const f = i.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => events.picture?.(r.result as string); r.readAsDataURL(f); };
    i.click();
  },
  /** Photos are looked for by the keyboard itself, with the person's own key. */
  canFind: () => !!A()?.photos,
  find: (q: string, colour: string, page: number) => A()?.photos?.(JSON.stringify({ q, colour, page })),
  photo: (id: string) => A()?.photo?.(id),
  /** Add-ons are fetched by the keyboard itself, so only when this page is part of it. */
  canFetch: () => !!A()?.addons,
  fetchAll: (ids: string[], sure = false) => A()?.addons?.(JSON.stringify(ids), sure),
  fetchStop: () => A()?.addonsStop?.(),
  fetchSet: (ids: string[], on: boolean) => A()?.addonsSet?.(JSON.stringify(ids), on),
  /** This page writes every setting of the keyboard as it changes, so one it takes away is really gone. */
  whole: false,
  ready: () => A()?.ready(),
  pickFolder: () => A()?.pickFolder(),
  refresh: () => A()?.refresh(),
  send: (name: string, text: string): string => (A() ? A()!.send(name, text) : 'web'),   // '' when WM Keyboard opened, else why not
  save: (name: string, text: string) => A()?.save(name, text),
  link: (route: string): string => (A() ? A()!.link(route) : 'web'),
  /** Copies a question and opens the share list, for the Claude app. '' when that worked. */
  async ask(text: string): Promise<string> { if (A()) return A()!.ask(text); try { await navigator.clipboard.writeText(text); return ''; } catch { return 'Copying is not allowed here. Try this in the app.'; } },
  clip: (): string => A()?.clip() ?? '',
  buzz: () => { if (A()) A()!.buzz(); else try { navigator.vibrate?.(12); } catch { /* not allowed here */ } },
  put(text: string) { if (A()) A()!.put(text); else try { localStorage.setItem(KEY, text); } catch { /* storage is off or full */ } },
  get(): string { if (A()) return A()!.get(); try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } },
};
