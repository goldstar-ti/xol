// The closing tour: where the controls a wizard used live on the real cards. Pure; Tour.tsx draws it.
export type Stop = { card: string; selector?: string; text: string; steps?: string[] };

// The stops for the steps a run used, in card order. A stop naming an unknown card is dropped and returned in `bad`.
export function tourFor(stops: Stop[], used: string[], cards: string[]): { stops: Stop[]; bad: Stop[] } {
  const live = stops.filter(s => !s.steps || s.steps.some(id => used.includes(id)));
  const bad = live.filter(s => !cards.includes(s.card));
  const kept = live.filter(s => cards.includes(s.card));
  return { stops: kept.map((s, i) => ({ s, i })).sort((a, b) => cards.indexOf(a.s.card) - cards.indexOf(b.s.card) || a.i - b.i).map(x => x.s), bad };
}

// Unknown cards across every stop a wizard could show, for the test that runs over all wizards.
export const unknownCards = (stops: Stop[], cards: string[]) => stops.filter(s => !cards.includes(s.card)).map(s => s.card);
