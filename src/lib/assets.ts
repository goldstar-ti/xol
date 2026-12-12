// The images a theme stores, as base64 text with no data: prefix. Every function that takes a theme edits the draft it is given.
import type { Obj, Theme } from './types';

export const MAX_DECALS = 6;
export const DECAL = { x: 0.5, y: 0.5, scale: 0.25, rotationDeg: 0, opacity: 1 };
export type Decal = { id: string } & typeof DECAL;
export const BACKGROUND = { portrait: 'backgroundImageBase64', landscape: 'backgroundImageLandscapeBase64' } as const;
export type Side = keyof typeof BACKGROUND;

export function toBase64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export const fileToBase64 = async (f: Blob) => toBase64(new Uint8Array(await f.arrayBuffer()));

const MIME: [string, string][] = [['/9j/', 'image/jpeg'], ['R0lGOD', 'image/gif'], ['UklGR', 'image/webp'], ['iVBOR', 'image/png']];
export const mimeOf = (b64: string) => MIME.find(([m]) => b64.startsWith(m))?.[1] ?? null;
export const toUrl = (b64: string) => `data:${mimeOf(b64) ?? 'application/octet-stream'};base64,${b64}`;
export const MAX_IMAGE = 10 * 1048576;
// Why a chosen file cannot be used, or null. `head` is its first 12 bytes, which is enough for every format `toUrl` names.
export const imageProblem = (name: string, size: number, head: Uint8Array) =>
  size > MAX_IMAGE ? `${name} is over 10 MB. Choose a smaller picture.` : mimeOf(toBase64(head)) ? null : `${name} is not a PNG, JPEG, GIF or WebP picture. Choose another file.`;
export const byteSize = (b64: string | null | undefined) => b64 ? Math.floor(b64.length * 3 / 4) - (b64.match(/=+$/)?.[0].length ?? 0) : 0;
export const sizeText = (n: number) => n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`;

export const background = (t: Theme | undefined, side: Side): string | null => t?.[BACKGROUND[side]] ?? null;
export const setBackground = (t: Theme, side: Side, b64: string) => { t[BACKGROUND[side]] = b64; };
export const clearBackground = (t: Theme, side: Side) => { t[BACKGROUND[side]] = null; };

export const decalKey = (id: string) => `decal:${id}`;
export const decalsOf = (t: Theme | undefined): Decal[] => t?.decals ?? [];
const nextId = (ds: Decal[]) => { let n = 1; while (ds.some(d => d.id === `d${n}`)) n++; return `d${n}`; };
// Adds a decal and its image together. Returns the new id, or null when six are already placed.
export function addDecal(t: Theme, b64: string): string | null {
  const ds: Obj[] = t.decals ??= [];
  if (ds.length >= MAX_DECALS) return null;
  const id = nextId(ds as Decal[]);
  ds.push({ id, ...DECAL });
  t.assets[decalKey(id)] = b64;
  return id;
}
export function removeDecal(t: Theme, id: string) {
  const i = decalsOf(t).findIndex(d => d.id === id);
  if (i >= 0) t.decals.splice(i, 1);
  delete t.assets[decalKey(id)];
}
