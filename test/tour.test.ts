import { describe, expect, it } from 'vitest';
import { tourFor, unknownCards, type Stop } from '../src/lib/tour';
import { KEY_TOUR } from '../src/ui/wizard/key/setupKey';
import { MANY_TOUR } from '../src/ui/wizard/many/setupMany';
import { REGISTRY } from '../src/ui/registry';

const cards = REGISTRY.map(e => e.id);

describe('tour stops', () => {
  it('keeps only stops for the steps used, in card order', () => {
    const { stops } = tourFor(KEY_TOUR, ['typing', 'flick', 'spread'], cards);
    expect(stops.map(s => s.card)).toEqual(['keyboard', 'keys', 'selected-keys', 'selected-keys']);
    expect(stops.filter(s => s.card === 'selected-keys').map(s => s.steps)).toEqual([['typing'], ['flick']]);
  });
  it('drops a stop naming an unknown card and reports it', () => {
    const odd: Stop[] = [{ card: 'nowhere', text: 'x' }, { card: 'keys', text: 'y' }];
    const r = tourFor(odd, [], cards);
    expect(r.stops.map(s => s.card)).toEqual(['keys']);
    expect(r.bad.map(s => s.card)).toEqual(['nowhere']);
  });
  it('names only real cards in every wizard tour', () => {
    for (const t of [KEY_TOUR, MANY_TOUR]) expect(unknownCards(t, cards)).toEqual([]);
  });
});
