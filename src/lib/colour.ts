// file: src/lib/colour.ts
// WM Keyboard stores colours as unsigned 32-bit ARGB integers (4279704615 = 0xFF171C27).
export const css = (c: number | null | undefined, fallback = 'transparent') =>
  c == null ? fallback : `rgb(${(c >>> 16) & 255} ${(c >>> 8) & 255} ${c & 255} / ${((c >>> 24) / 255).toFixed(3)})`;
export const hex = (c: number) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
export const alpha = (c: number) => c >>> 24;
export const argb = (hex6: string, a = 255) => ((a << 24) | parseInt(hex6.slice(1), 16)) >>> 0;
