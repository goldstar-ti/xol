// file: src/ui/shapes.ts
// How a theme draws a key and the board: shape, per-kind radius, gradients and colours.
import type { CSSProperties } from 'react';
import { css } from './colour';
import type { Key, Obj, Theme } from './types';

type Shape = 'rounded' | 'sharp' | 'pill' | 'cut' | 'squircle' | 'circle' | 'hexagon' | 'diamond' | 'oval';
// The nine named shapes are drawn as themselves (squircle needs newer Chrome); the other 34 are approximated by their nearest.
const NEAREST: Record<string, Shape> = {
  ROUNDED: 'rounded', SHARP: 'sharp', PILL: 'pill', CUT: 'cut', SQUIRCLE: 'squircle', CIRCLE: 'circle', HEXAGON: 'hexagon', DIAMOND: 'diamond', OVAL: 'oval',
  NONE: 'sharp', ARCH: 'rounded', LEAF: 'rounded', SLANT: 'cut', SCALLOP: 'rounded', TICKET: 'cut', COOKIE: 'circle', SUNNY: 'circle', FLOWER: 'circle', CLOVER: 'squircle',
  SEMICIRCLE: 'pill', TRIANGLE: 'diamond', ARROW: 'hexagon', FAN: 'oval', CLAMSHELL: 'oval', PENTAGON: 'hexagon', GEM: 'diamond', VERY_SUNNY: 'circle', COOKIE_4: 'squircle',
  COOKIE_6: 'circle', COOKIE_7: 'circle', COOKIE_9: 'circle', CLOVER_8: 'circle', BURST: 'circle', SOFT_BURST: 'circle', BOOM: 'circle', SOFT_BOOM: 'circle', PUFFY: 'oval',
  PUFFY_DIAMOND: 'diamond', GHOST: 'rounded', PIXEL_CIRCLE: 'circle', PIXEL_TRIANGLE: 'diamond', BUN: 'pill', HEART: 'oval',
};
const shapeOf = (name = 'ROUNDED'): Shape => NEAREST[name] ?? 'rounded';

const kindOf = (k: Key) => { const t = k.action.type; return t === 'text' || t === 'space' ? 'key' : ['enter', 'newline', 'editor_action'].includes(t) ? 'action' : 'modifier'; };

function shape(t: Theme | undefined, k: Key): CSSProperties {
  const kind = kindOf(k), dp = (kind === 'modifier' ? t?.modifierKeyCornerRadiusDp : kind === 'action' ? t?.actionKeyCornerRadiusDp : null) ?? t?.keyCornerRadiusDp ?? 8;
  const clip = (clipPath: string) => ({ clipPath });
  switch (shapeOf(t?.keyShape)) {
    case 'sharp': return { borderRadius: 0 };
    case 'pill': return { borderRadius: 999 };
    case 'oval': return { borderRadius: '50%' };
    case 'squircle': return { borderRadius: '35%', cornerShape: 'squircle' } as CSSProperties;
    case 'circle': return clip('circle(closest-side)');
    case 'diamond': return clip('polygon(50% 0, 100% 50%, 50% 100%, 0 50%)');
    case 'hexagon': return clip('polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)');
    case 'cut': return clip(`polygon(${dp}px 0, calc(100% - ${dp}px) 0, 100% ${dp}px, 100% calc(100% - ${dp}px), calc(100% - ${dp}px) 100%, ${dp}px 100%, 0 calc(100% - ${dp}px), 0 ${dp}px)`);
    default: return { borderRadius: dp };
  }
}

// Android angles start at the right edge, CSS at the top, so a linear angle is turned by 90 degrees.
export function gradient(g: Obj | null | undefined): string | undefined {
  const raw = g?.colors ?? g?.colours ?? g?.stops;
  if (!Array.isArray(raw) || !raw.length) return undefined;
  const stops = raw.map((s: number | Obj) => css(typeof s === 'number' ? s : s.color ?? s.colour)).join(', ');
  const type = String(g?.type ?? g?.kind ?? 'LINEAR').toUpperCase();
  return type === 'RADIAL' ? `radial-gradient(${stops})` : type === 'SWEEP' ? `conic-gradient(${stops})` : `linear-gradient(${(g?.angleDeg ?? 0) + 90}deg, ${stops})`;
}

export function skin(k: Key, t: Theme | undefined, on: boolean): CSSProperties {
  const o = t?.keyOverrides?.[k.label ?? ''] ?? {}, ty = k.action.type, plain = ty === 'text' || ty === 'space';
  return {
    background: css(o.background ?? (ty === 'enter' ? t?.enterKeyBackground : plain ? t?.keyBackground : t?.modifierKeyBackground), 'var(--wb-raise)'),
    backgroundImage: o.background == null ? gradient(t?.keyGradient) : undefined,
    color: css(o.text ?? (ty === 'enter' ? t?.enterKeyText : plain ? t?.keyText : t?.modifierKeyText ?? t?.keyText), 'var(--wb-text)'),
    ...shape(t, k),
    border: `${t?.keyBorderWidthDp ?? 0}px solid ${css(o.border ?? t?.keyBorderColor)}`,
    outline: on ? '2px solid var(--wb-accent-deep)' : undefined, outlineOffset: 1,
  };
}

export const boardSkin = (t: Theme | undefined): CSSProperties => {
  // A picture lies over the board's own colour at full strength, and the board's colour again over that, as see-through as the theme says: it dims the picture.
  const pic = t?.previewImage ?? (t?.backgroundImageBase64 ? `data:image/webp;base64,${t.backgroundImageBase64}` : ''), c = css(t?.boardBackground, 'var(--wb-panel)');
  return pic ? { backgroundColor: css(((t!.boardBackground as number) | 0xff000000) >>> 0), backgroundImage: `linear-gradient(${c},${c}),url("${pic}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: c, backgroundImage: gradient(t?.boardGradient) };
};

export const ICON: Record<string, string> = { delete: 'backspace', enter: 'arrow-elbow-down-left', shift: 'arrow-fat-up', language_switch: 'globe' };
export const GLYPH: Record<string, string> = { delete: '⌫', enter: '↵', shift: '⇧', space: '', symbols: '?123', letters: 'ABC', language_switch: 'lang' };

export function hints(k: Key, t: Theme | undefined): { tl?: string; tr?: string; scale: number } {
  const show = !t?.hideHint || t?.forceHint, scale = (t?.hintFontScale ?? 1) * (k.hintScale ?? 1);
  return show ? { tl: k.shiftLabel ?? undefined, tr: k.longPress[0], scale } : { scale };
}
