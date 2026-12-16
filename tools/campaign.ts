/** Bots play the whole ten days, to show whether the story's prices are fair. Run `npm run campaign`. */
import { STYLES, play, quantiles } from './bots';
import {
  bankDay,
  daySeed,
  newCampaign,
  nextDay,
  pitchFor,
  script,
  seatsAffordable,
  setupFor,
  type Promise_,
} from '../src/story/campaign';

const runs = Number(process.argv[2] ?? 120);
console.log(
  `${runs} stories each. Bank in £m after each day, typical run. These bots say yes to every client, and never pull the lever or stay late.\n`,
);
for (const name of ['clicks at random', 'first-timer', 'leaves early', 'holds nerve', 'holds and ruins']) {
  const banks: number[][] = [];
  const seats = [0, 0, 0, 0];
  let kept = 0;
  let jobs = 0;
  for (let i = 0; i < runs; i++) {
    const c = newCampaign(i * 101 + 1);
    const b: number[] = [];
    do {
      const yes: Promise_[] = script(c).clients.map((id) => ({
        client: id,
        answer: 'yes',
        pitch: pitchFor(c, id),
        fee: 1,
      }));
      const d = play(daySeed(c), STYLES[name], setupFor(c, yes));
      d.phase = 'done';
      bankDay(c, d);
      kept += c.history.at(-1)!.kept;
      jobs += yes.length;
      b.push(c.bank);
    } while (nextDay(c));
    banks.push(b);
    seats[seatsAffordable(c, script(c).setup.seatPrice)]++;
  }
  const mid = banks[0].map((_, day) => (quantiles(banks.map((b) => b[day]))[1] / 1e6).toFixed(1).padStart(5));
  console.log(
    name.padEnd(17),
    mid.join(' '),
    '| seats 0/1/2/3:',
    seats.map((n) => `${Math.round((n / runs) * 100)}%`).join(' '),
    `| promises kept ${Math.round((kept / jobs) * 100)}%`,
  );
}
