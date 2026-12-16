import { beforeEach, describe, expect, it, vi } from 'vitest';

const n = vi.hoisted(() => ({ calls: 0 }));
vi.mock('@fontsource-variable/literata/opsz.css', () => { if (n.calls++ === 0) throw new Error('The font file did not load.'); return {}; });

describe('loadFont', () => {
  beforeEach(() => { vi.stubGlobal('document', { fonts: { load: vi.fn(async () => []) } }); });
  it('retries after a load fails instead of caching the failure', async () => {
    const { loadFont } = await import('../src/lib/fonts');
    await expect(loadFont('literata')).rejects.toThrow();
    await expect(loadFont('literata')).resolves.toBeUndefined();
    expect(n.calls).toBe(2);
  });
  it('shares one load while it is cached', async () => {
    const { loadFont } = await import('../src/lib/fonts');
    expect(loadFont('literata')).toBe(loadFont('literata'));
  });
});
