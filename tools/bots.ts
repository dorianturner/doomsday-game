/**
 * Robots that play hundreds of days and report how much money each way of playing makes.
 * Run `npm run bots` after any change to content.ts or day.ts.
 *
 * What should be true: clicking at random loses. Leaving a run too early is safe and dull. Staying a while pays best.
 * Staying for ever is ruin. If those four stop being true, the gamble is broken.
 */
import { pathToFileURL } from 'node:url';
import {
  STANDARD_DAY,
  apply,
  createDay,
  gain,
  on,
  risk,
  running,
  step,
  worth,
  type Day,
  type DaySetup,
} from '../src/sim/day';

export interface Style {
  /** Gets out when the shown risk reaches this. */
  leaveAt: number;
  /** Seconds to notice a crowd moving. */
  slow: number;
  bet: number;
  shorts?: boolean;
  ruins?: boolean;
}

/** Player randomness is separate from the day's, so the same days are used for every bot. */
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export function play(seed: number, s: Style | 'random', setup: DaySetup = STANDARD_DAY): Day {
  const d = createDay(seed, setup);
  const roll = dice(seed + 77);
  apply(d, { type: 'ring' });
  while (d.phase === 'market') {
    for (const id of d.board) {
      const st = d.stands[id];
      const p = d.pos[id];
      if (s === 'random') {
        if (roll() < 0.02) apply(d, p ? { type: 'close', id } : { type: roll() < 0.5 ? 'buy' : 'short', id });
        continue;
      }
      if (on(d, 'goose')?.stand === id && roll() < 0.3) apply(d, { type: 'shoo', id });
      const age = d.t - st.since;
      if (!p) {
        const late = risk(d, id) > s.leaveAt * 0.4;
        if ((st.mood === 'gathering' && age > s.slow) || (st.mood === 'bubble' && !late))
          apply(d, { type: 'buy', id, bet: s.bet });
        if (s.shorts && ((st.mood === 'leaving' && age > s.slow) || (st.mood === 'panic' && !late)))
          apply(d, { type: 'short', id, bet: s.bet });
      } else if (running(st) === p.dir) {
        if (risk(d, id) >= s.leaveAt) {
          const top = p.dir > 0 && gain(d, id) > 0;
          apply(d, { type: 'close', id });
          // The wicked one: sell at the top, bet on the fall, then cause it.
          if (s.ruins && top && risk(d, id) > 0.1 && apply(d, { type: 'short', id, bet: s.bet }))
            apply(d, { type: 'ruin', id });
        }
      } else if (st.mood === 'dazed' || (st.mood === 'calm' && age > 3) || running(st) === -p.dir)
        apply(d, { type: 'close', id });
    }
    step(d);
    d.events.length = 0;
  }
  return d;
}

export const STYLES: Record<string, Style | 'random'> = {
  'clicks at random': 'random',
  'first-timer': { leaveAt: 0.05, slow: 2.2, bet: 0 },
  'leaves early': { leaveAt: 0.04, slow: 1, bet: 1 },
  'holds nerve': { leaveAt: 0.12, slow: 1, bet: 1, shorts: true },
  'never leaves': { leaveAt: 9, slow: 1, bet: 1, shorts: true },
  'holds and ruins': { leaveAt: 0.12, slow: 1, bet: 1, shorts: true, ruins: true },
  'far too much': { leaveAt: 0.12, slow: 1, bet: 2, shorts: true, ruins: true },
};

export function quantiles(values: number[]): [number, number, number] {
  const v = values.slice().sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map((q) => v[Math.floor(v.length * q)]) as [number, number, number];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const days = Number(process.argv[2] ?? 500);
  console.log(`${days} days each, money at the bell in £m (start ${STANDARD_DAY.cash / 1e6})\n`);
  console.log('style'.padEnd(20), 'bad day', 'typical', 'good day', '  average', ' best trade', ' worst trade');
  for (const [name, style] of Object.entries(STYLES)) {
    const runs = Array.from({ length: days }, (_, i) => play(i + 1, style));
    const m = (n: number) => (n / 1e6).toFixed(2);
    const q = quantiles(runs.map(worth)).map((x) => m(x).padStart(7));
    const mean = runs.reduce((a, r) => a + worth(r), 0) / days;
    console.log(
      name.padEnd(20),
      q.join(' '),
      m(mean).padStart(9),
      m(quantiles(runs.map((r) => r.best))[1]).padStart(11),
      m(quantiles(runs.map((r) => r.worst))[1]).padStart(12),
    );
  }
}
