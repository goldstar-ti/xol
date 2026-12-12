import { describe, expect, it } from 'vitest';
import { backward, forward } from '../src/ui/widgets/Cursor';
import { distance, ring } from '../src/ui/widgets/Distances';
import { bubble, Z as POPUP_Z } from '../src/ui/widgets/KeyPopup';
import { scaleOf } from '../src/ui/widgets/PanelHeights';
import { floating } from '../src/ui/widgets/Placement';
import { tool, Z as TOOL_Z } from '../src/ui/widgets/Toolbar';

describe('placement', () => {
  it('centres a floating board on its fractions and keeps it on the screen', () => {
    const mid = floating(0.5, 0.5, 320, 1);
    expect(mid.left + mid.w / 2).toBeCloseTo(75);
    expect(mid.top + mid.h / 2).toBeCloseTo(162.5);
    const corner = floating(0, 1, 500, 1.6);
    expect(corner.left).toBe(2);
    expect(corner.top + corner.h).toBe(323);
  });
  it('grows with its width and height scale', () => {
    expect(floating(0.5, 0.5, 400, 1).w).toBeGreaterThan(floating(0.5, 0.5, 240, 1).w);
    expect(floating(0.5, 0.5, 320, 1.6).h).toBeCloseTo(floating(0.5, 0.5, 320, 1).h * 1.6);
  });
});

describe('distances', () => {
  it('turns a distance in dp into a ring and back', () => {
    for (const dp of [8, 22, 64, 96]) expect(distance(ring(dp))).toBeCloseTo(dp);
    expect(ring(22)).toBeCloseTo(35.2);
  });
});

describe('key popup', () => {
  it('is the key width times the scale plus a little, and the height in dp', () => {
    expect(bubble(1, 110)).toEqual({ w: 104, h: 110 * POPUP_Z });
    expect(bubble(2, 32).w).toBe(192);
  });
});

describe('toolbar', () => {
  it('puts the handles on the first tool for the dp values shown', () => {
    const g = tool(38, 38, 22, 20, 4);
    expect(g.right).toBe(6 + 38 * TOOL_Z);
    expect(g.cy).toBe(4 * TOOL_Z + 19 * TOOL_Z);
    expect(g.iconCorner).toBe(22);
    expect(tool(38, 38, 22, 0, 4).corner[0]).toBe(6);
  });
});

describe('cursor on the space bar', () => {
  const text = 'the quick brown fox';
  it('moves the caret one character per step along the space bar, either way', () => {
    expect(forward(10, 80, 16, text.length)).toBe(13);
    expect(forward(10, -60, 16, text.length)).toBe(8);
    expect(forward(1, -500, 16, text.length)).toBe(0);
    expect(forward(17, 500, 16, text.length)).toBe(text.length);
  });
  it('moves back a character per step, then a word per word step, away from backspace', () => {
    expect(backward(text, 19, 0, 20, 72)).toBe(19);
    expect(backward(text, 19, 40, 20, 72)).toBe(18);
    expect(backward(text, 19, 120, 20, 72)).toBe(16);
    expect(backward(text, 19, 240, 20, 72)).toBe(10);
    expect(backward(text, 19, 5000, 20, 72)).toBe(0);
  });
});

describe('panel heights', () => {
  it('fills the same band with each panel’s largest extra height', () => { expect(600 * scaleOf(600)).toBeCloseTo(400 * scaleOf(400)); });
});
