/** Exact chance that `draws` more cards from `deck` add up to at least `need`. Counted, never estimated, so the number on screen is true. */
export function chanceAtLeast(need: number, deck: readonly number[], draws: number): number {
  if (need <= 0) return 1;
  if (draws === 0) return 0;
  let hits = 0;
  let total = 0;
  const walk = (from: number, left: number, sum: number): void => {
    if (left === 0) {
      total++;
      if (sum >= need) hits++;
      return;
    }
    for (let i = from; i <= deck.length - left; i++) walk(i + 1, left - 1, sum + deck[i]);
  };
  walk(0, draws, 0);
  return hits / total;
}

export function without(deck: readonly number[], value: number): number[] {
  const d = deck.slice();
  d.splice(d.indexOf(value), 1);
  return d;
}
