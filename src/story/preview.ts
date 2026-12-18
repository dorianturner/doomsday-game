import type { DealId } from '../sim/content';
import { apply, createDay, post, STANDARD_DAY, step, MULTIPLIERS } from '../sim/day';
import type { Example } from './powers';

/** Play a tiny example on a separate desk, including actual bell charges. */
export function preview(deal: DealId, example: Example, gift: boolean) {
  const d = createDay(1, {
    ...STANDARD_DAY,
    plans: [],
    chips: 100,
    deals: { harbour: deal },
    gifts: gift ? ['harbour'] : [],
  });
  apply(d, { type: 'ring' });
  apply(d, { type: 'buy', id: 'harbour' });
  const count = example.count ?? 1;
  const play = (gain: number, key: string) => {
    d.moves = [{ id: 'harbour', base: gain / MULTIPLIERS[count], key, disaster: false }];
    post(d, count);
  };
  example.before?.forEach((n, i) => play(n, 'before' + i));
  const initial = d.hand;
  if (!example.early) d.t = d.setup.seconds - 0.1;
  if (example.bell) step(d);
  else play(example.move, 'example');
  return d.hand - initial;
}
