// Backdrops drawn as shapes in the theme's own colours: flat, few pieces, and never far from the backdrop's own shade, so keys stay easy to find.
import { hex } from './colour';
import { ink, lch, type Trio } from './mix';

export const W = 1000, H = 700;
export type Art = { id: string; n: string };
export const ARTS: Art[] = [{ id: 'hills', n: 'Hills' }, { id: 'waves', n: 'Waves' }, { id: 'sun', n: 'Sun' }, { id: 'rings', n: 'Rings' }, { id: 'slopes', n: 'Slopes' }, { id: 'blocks', n: 'Blocks' }, { id: 'arches', n: 'Arches' }, { id: 'leaves', n: 'Leaves' }, { id: 'dots', n: 'Dots' }, { id: 'grid', n: 'Lines' }];
/** The same number always gives the same drawing. */
const dice = (seed: number) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

/** Backdrop first, then four shades stepping away from it, then a softened accent. */
export function shades(t: Trio, dark: boolean, power: number): number[] {
  const [l, c, h] = lch(t.back), a = lch(t.accent), k = lch(t.keys), step = (dark ? 0.034 : -0.034) * (0.8 + power * 0.25);
  return [t.back, ...[1, 2, 3, 4].map(i => ink(l + step * i, c + 0.008 * i, h + (k[1] > 0.02 ? (((k[2] - h + 540) % 360) - 180) * 0.05 * i : 0))), ink(dark ? Math.min(0.62, l + 0.26) : Math.max(0.72, l - 0.1), Math.min(a[1], 0.11), a[2])];
}
export function draw(id: string, t: Trio, dark: boolean, power: number, seed: number): { svg: string; tones: number[] } {
  const p = shades(t, dark, power), c = p.map(hex), r = dice(seed + 1), at = (a: number, b: number) => a + r() * (b - a), out: string[] = [], put = (s: string) => out.push(s);
  const hump = (y: number, high: number, n: number) => { const x0 = -at(0, 200), w = (W + 400) / n; let d = `M${x0.toFixed(0)} ${H}V${y.toFixed(0)}`; for (let i = 0; i < n + 1; i++) d += `q${(w / 4).toFixed(0)} ${(-high * at(0.6, 1.2)).toFixed(0)} ${(w / 2).toFixed(0)} 0t${(w / 2).toFixed(0)} 0`; return `${d}V${H}Z`; };
  if (id === 'hills') { put(`<circle cx="${at(180, 820).toFixed(0)}" cy="${at(120, 210).toFixed(0)}" r="${at(60, 95).toFixed(0)}" fill="${c[5]}"/>`); [0, 1, 2, 3].forEach(i => put(`<path d="${hump(260 + i * 115, 120 - i * 14, 2 + i)}" fill="${c[i + 1]}"/>`)); }
  else if (id === 'waves') [0, 1, 2, 3].forEach(i => put(`<path d="${hump(120 + i * 150, 62, 4)}" fill="${c[i + 1]}"/>`));
  else if (id === 'sun') { const x = at(250, 750), y = at(330, 430); [560, 430, 310, 195].forEach((q, i) => put(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${q}" fill="${c[i + 1]}"/>`)); put(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="96" fill="${c[5]}"/>`); }
  else if (id === 'rings') for (const [x, y] of [[at(-40, 120), at(500, 740)], [at(820, 1040), at(-40, 160)]]) for (let i = 8; i > 0; i--) put(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${i * 62}" fill="none" stroke="${i === 3 ? c[5] : c[1 + (i % 4)]}" stroke-width="22"/>`);
  else if (id === 'slopes') { let x = -300; for (let i = 0; x < W + 100; i++) { const w = at(110, 260); put(`<path d="M${x.toFixed(0)} ${H}L${(x + 340).toFixed(0)} 0h${w.toFixed(0)}L${(x + w).toFixed(0)} ${H}Z" fill="${i % 6 === 3 ? c[5] : c[i % 5]}"/>`); x += w; } }
  else if (id === 'blocks') for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) { const v = Math.floor(r() * 5), X = x * 143, Y = y * 143; put(`<rect x="${X}" y="${Y}" width="144" height="144" fill="${c[v]}"/>`); if (r() < 0.45) { const k = Math.floor(r() * 4), cx = X + (k % 2) * 143, cy = Y + (k > 1 ? 143 : 0); put(`<clipPath id="b${x}${y}"><rect x="${X}" y="${Y}" width="143" height="143"/></clipPath><circle cx="${cx}" cy="${cy}" r="143" clip-path="url(#b${x}${y})" fill="${r() < 0.18 ? c[5] : c[(v + 2) % 5]}"/>`); } }
  else if (id === 'arches') for (let x = 0; x < 5; x++) { const X = 100 + x * 200, Y = at(200, 520); [96, 70, 44].forEach((q, i) => put(`<path d="M${X - q} ${H}V${Y.toFixed(0)}a${q} ${q} 0 0 1 ${2 * q} 0V${H}Z" fill="${i === 2 && x % 3 === 1 ? c[5] : c[i + 1]}"/>`)); }
  else if (id === 'leaves') for (let i = 0; i < 26; i++) { const x = (i % 7) * 165 + at(-30, 30) + (Math.floor(i / 7) % 2) * 80, y = Math.floor(i / 7) * 205 + at(-20, 50), s = at(0.8, 1.35), f = i % 9 === 4 ? c[5] : c[1 + (i % 4)]; put(`<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${at(-70, 70).toFixed(0)}) scale(${s.toFixed(2)})"><path d="M0 -95C62 -45 62 45 0 95C-62 45 -62 -45 0 -95Z" fill="${f}"/><path d="M0 -80V120" stroke="${c[0]}" stroke-width="5" fill="none"/></g>`); }
  else if (id === 'dots') { const big = Math.floor(at(0, 60)); for (let i = 0, y = 35; y < H; y += 70) for (let x = 35 + (((y - 35) / 70) % 2) * 35; x < W; x += 70, i++) { const q = 7 + 17 * Math.abs(Math.sin(x / 260 + y / 330 + seed)); put(`<circle cx="${x}" cy="${y}" r="${q.toFixed(1)}" fill="${i % 61 === big ? c[5] : c[2 + (i % 2)]}"/>`); } }
  else if (id === 'grid') { for (let i = 0; i < 22; i++) { let d = `M-20 ${i * 36 - 40}`; const lift = at(20, 60); for (let x = 0; x < 6; x++) d += `q${100} ${x % 2 ? lift.toFixed(0) : (-lift).toFixed(0)} 200 0`; put(`<path d="${d}" fill="none" stroke="${i % 11 === 5 ? c[5] : c[3]}" stroke-width="${i % 11 === 5 ? 7 : 4}"/>`); } }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="${c[0]}"/>${out.join('')}</svg>`, tones: p };
}
export const url = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
