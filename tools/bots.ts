/**
 * Robots that play hundreds of days and report how much money each way of playing makes.
 * Run `npm run bots` after any change to content.ts or day.ts. If quick selling beats holding, or random play makes money, the game is broken.
 */
import {
  createDay,
  STANDARD_DAY,
  step,
  apply,
  worth,
  feeds,
  night,
  type Day,
  type DaySetup,
  type News,
} from '../src/sim/day';
import { tradeable } from '../src/sim/content';
import { pathToFileURL } from 'node:url';

export interface Style {
  skill: number;
  reaction: number;
  holdFor: number;
  useCircle?: boolean;
  sabotage?: boolean;
  contracts?: boolean;
}

/** Player randomness is separate from the day's, so the same days are used for every bot. */
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export function play(seed: number, s: Style | 'random', setup: DaySetup = STANDARD_DAY): Day {
  const d = createDay(seed, setup);
  const roll = dice(seed + 77);
  if (s !== 'random' && s.contracts) {
    const worthIt = ['nerve', 'streak', 'both', 'vigil', 'crash', 'clean', 'save', 'throw'];
    d.contracts
      .map((k, i) => [worthIt.indexOf(k.kind), i])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 2)
      .forEach(([, index]) => apply(d, { type: 'contract', index }));
  }
  const clean = d.contracts.some((k) => k.kind === 'clean' && k.status === 'open');
  apply(d, { type: 'ring' });
  const seen = new Set<string>();
  const act = (id: News['id'], dir: number) => {
    if (d.pos[id] && d.pos[id].dir !== dir) apply(d, { type: 'close', id });
    apply(d, { type: dir > 0 ? 'buy' : 'short', id });
  };
  while (d.phase === 'market') {
    if (s === 'random') {
      for (const id of d.board)
        if (roll() < 0.03) apply(d, d.pos[id] ? { type: 'close', id } : { type: roll() < 0.5 ? 'buy' : 'short', id });
    } else {
      for (const n of d.news) {
        const key = n.id + n.at;
        if (n.stage === 'telling' && d.t > n.at - tradeable(n.id).tell + s.reaction && !seen.has(key)) {
          seen.add(key);
          act(n.id, roll() < s.skill ? n.dir : -n.dir);
        }
        if (s.useCircle && n.stage === 'landed' && d.t > n.landedAt + s.reaction && !seen.has('k' + key)) {
          seen.add('k' + key);
          act(feeds(d, n.id), -n.dir);
        }
      }
      for (const id of d.board) if (d.pos[id]?.held > s.holdFor) apply(d, { type: 'close', id });
      if (s.sabotage && !clean && d.sabotages < d.setup.sabotages && d.t > 10 + d.sabotages * 20) {
        apply(d, { type: 'short', id: 'harbour' });
        apply(d, { type: 'sabotage', id: 'harbour' });
      }
    }
    step(d);
    d.events.length = 0;
  }
  return d;
}

export const STYLES: Record<string, Style | 'random'> = {
  'clicks at random': 'random',
  'first-timer': { skill: 0.75, reaction: 1.6, holdFor: 5 },
  'sells early': { skill: 0.9, reaction: 1, holdFor: 3.2, useCircle: true },
  'holds nerve': { skill: 0.9, reaction: 1, holdFor: 60, useCircle: true },
  '+ sabotage': { skill: 0.9, reaction: 1, holdFor: 60, useCircle: true, sabotage: true },
  '+ contracts': { skill: 0.9, reaction: 1, holdFor: 60, useCircle: true, sabotage: true, contracts: true },
  perfect: { skill: 1, reaction: 0.2, holdFor: 60, useCircle: true, sabotage: true, contracts: true },
};

export function quantiles(values: number[]): [number, number, number] {
  const v = values.slice().sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map((q) => v[Math.floor(v.length * q)]) as [number, number, number];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const days = Number(process.argv[2] ?? 500);
  console.log(
    `${days} days each, money at the bell in £m (start ${STANDARD_DAY.cash / 1e6}, three seats cost ${(3 * STANDARD_DAY.seatPrice) / 1e6})\n`,
  );
  console.log('style'.padEnd(20), 'bad day', 'typical', 'good day', ' saves all');
  const contracts: Record<string, [number, number]> = {};
  for (const [name, style] of Object.entries(STYLES)) {
    const runs = Array.from({ length: days }, (_, i) => play(i + 1, style));
    const q = quantiles(runs.map(worth)).map((x) => (x / 1e6).toFixed(2).padStart(7));
    const all = runs.filter((r) => night(r).seats === 3).length / days;
    console.log(name.padEnd(20), q.join(' '), `${Math.round(all * 100)}%`.padStart(9));
    if (name === '+ contracts')
      for (const r of runs)
        for (const k of r.contracts)
          if (k.status !== 'offered') {
            const c = (contracts[k.kind] ??= [0, 0]);
            c[1]++;
            if (k.status === 'done') c[0]++;
          }
  }
  console.log('\ncontracts finished by "+ contracts"');
  for (const [k, [done, n]] of Object.entries(contracts))
    console.log(' ', k.padEnd(8), `${Math.round((done / n) * 100)}%`.padStart(5), `of ${n}`);
}
